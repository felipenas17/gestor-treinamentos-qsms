// Modelos do Gemini usados pelas 3 rotas /api/gemini/* (perguntas das provas, cadastro de procedimento e assistente).
// Ficam num só lugar: o Google aposenta modelos de tempos em tempos (o gemini-2.0-flash saiu do ar em 01/06/2026 e as
// chamadas passaram a falhar com 404) e os mais novos às vezes respondem 503 "alta demanda". Por isso a chamada tenta
// os modelos em ordem: se um estiver fora do ar ou sobrecarregado, tenta o seguinte.
// Modelos e datas de desligamento: https://ai.google.dev/gemini-api/docs/deprecations
import type { GoogleGenAI } from '@google/genai';

// Ordem: o mais novo primeiro; o flash-lite fica por último (capacidade separada, serve de rede de segurança).
export const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'] as const;

type GenerateParams = Parameters<GoogleGenAI['models']['generateContent']>[0];

export async function gerarComGemini(ai: GoogleGenAI, params: Omit<GenerateParams, 'model'>) {
  let ultimoErro: unknown;
  for (const model of GEMINI_MODELS) {
    try {
      return await ai.models.generateContent({ ...params, model });
    } catch (e) {
      ultimoErro = e;
      console.warn(`[gemini] modelo ${model} falhou, tentando o próximo:`, e instanceof Error ? e.message.slice(0, 200) : String(e).slice(0, 200));
    }
  }
  throw ultimoErro;
}
