// Modelo do Gemini usado pelas 3 rotas /api/gemini/* (perguntas das provas, cadastro de procedimento e assistente).
// Fica num só lugar: o Google aposenta modelos de tempos em tempos (o gemini-2.0-flash saiu do ar em 01/06/2026 e as
// chamadas passaram a falhar com 404), e assim a troca é uma linha só, igual para as três rotas.
// Modelos e datas de desligamento: https://ai.google.dev/gemini-api/docs/deprecations
export const GEMINI_MODEL = 'gemini-3.8-flash';
