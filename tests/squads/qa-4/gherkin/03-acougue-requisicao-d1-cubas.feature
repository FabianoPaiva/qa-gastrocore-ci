# language: pt
Funcionalidade: Operações UAN v0.4.0 — Beneficiamento de Açougue, Requisição D-1 e Modo Cubas GN
  Como Estoquista, Cozinheiro Líder ou Gerente da UAN
  Quero registrar o beneficiamento de proteínas no açougue, controlar requisições D-1 com devolução e pesar sobras por Cubas Gastronorm
  Para controlar perdas de limpeza/descongelamento e garantir rastreabilidade operacional

  @caminho-feliz @acougue
  Cenário: Beneficiamento de proteína bovina dentro da meta de perda (<= 18%)
    Dado que estou no painel de Beneficiamento de Proteínas (Açougue)
    Quando registro o processamento de 50.00 kg brutos de "Patinho Bovino" (categoria "bovino")
    E informo perda de apara de 5.00 kg e rejeito de 2.00 kg
    Então o peso líquido aproveitável deve ser 43.00 kg
    E a perda total deve ser 7.00 kg (14,00%)
    E o Fator de Correção real apurado deve ser 1.16
    E o status do processamento deve ser "dentro_da_meta"

  @regra-negocio @acougue @descongelamento
  Cenário: Beneficiamento com quebra de descongelamento estourando o limite da categoria Aves (> 15%)
    Dado que registro 40.00 kg brutos de "Peito de Frango Congelado" (categoria "aves", limite 15%)
    E o peso pós-descongelamento foi de 36.00 kg (quebra de 4.00 kg no degelo)
    E informo mais 2.50 kg de apara e 1.00 kg de rejeito
    Então o peso líquido final deve ser 32.50 kg
    E a perda total acumulada sobre o peso bruto deve ser 7.50 kg (18,75%)
    E o status deve ser sinalizado como "acima_do_limite"

  @caminho-feliz @requisicao-d1
  Cenário: Fluxo de Requisição D-1 com entrega parcial e cálculo de pendência
    Dado que foi gerada uma Requisição D-1 solicitando 30.00 kg de "Feijão Carioca" para o dia seguinte
    Quando o almoxarifado separa e entrega apenas 22.50 kg
    Então a quantidade pendente ("pendingQty") calculada deve ser 7.50 kg
    E quando a entrega complementar de 7.50 kg é concluída (total entregue 30.00 kg)
    Então a quantidade pendente deve passar a ser 0 kg

  @caminho-feliz @cubas-gn
  Cenário: Apontamento rápido de desperdício e produção via Modo Cubas Gastronorm (GN)
    Dado que estou operando o apontamento por Modo Cubas GN na balança do KDS
    Quando informo 4 cubas GN 1/1 com peso médio padronizado de 4.50 kg por cuba
    Então o peso total calculado automaticamente deve ser 18.00 kg
