# Regras de acesso por módulo

`regras.py` é a fonte única: para cada tabela, quem **vê** e quem **edita** (por módulo).

```
cd scripts/acesso-regras && python3 gera.py
```

Gera: `supabase/migrations/20261207_acesso_rls_corte.sql` (políticas), `supabase/reverter/..._reverter.sql` (volta ao estado anterior; fica fora de migrations/ de propósito, para nunca rodar sozinho) e
`lib/acesso-tabelas.ts` (guarda de edição no site).

Tabela nova do portal: adicione em `regras.py`, rode `gera.py` e aplique `select acesso.proteger_tabela('tabela', array['modulo'], array['modulo']);`.
Sem isso a tabela nova nasce aberta para quem estiver logado.
