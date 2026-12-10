# language: pt
Funcionalidade: Backoffice — Fichas Técnicas, Precificação e Planejamento de Cardápio
  Como Nutricionista RT, Gerente ou Financeiro da Bondegusto Refeições Coletivas
  Quero elaborar fichas técnicas com Fator de Correção e planejar cardápios por unidade e turno
  Para controlar o Custo por PAX, o CMV e a Margem Bruta segundo os semáforos da UAN

  Contexto:
    Dado que o sistema GastroCore ERP v0.4.0 está disponível no ambiente Lab/HML
    E existem as unidades operacionais cadastradas:
      | código  | nome                                 | pax_padrao | preco_contrato |
      | IND-01  | Fábrica Alpha (Industrial)           | 550        | 14.50          |
      | HOSP-02 | Hospital São Lucas (Hospitalar)      | 320        | 18.90          |
      | ESC-03  | Colégio Monteiro Lobato (PNAE)       | 420        | 12.80          |

  @caminho-feliz @ficha-tecnica
  Cenário: Cálculo automático de Fator de Correção (FC), Fator de Cocção (FCoc) e Custo por Porção
    Dado que estou autenticado no Backoffice como "nutricionista" (Dra. Beatriz Moura)
    Quando cadastro uma ficha técnica com rendimento de 100 porções
    E adiciono o insumo "Alcatra Bovina" com Peso Bruto de 12.0 kg, Peso Líquido de 10.0 kg e custo unitário de R$ 38,00/kg
    E informo o Peso Cozido final de 8.0 kg
    Então o Fator de Correção (FC) calculado deve ser 1.20
    E o Fator de Cocção (FCoc) calculado deve ser 0.80
    E o custo total do insumo na receita deve ser R$ 456,00
    E o custo por porção deve ser R$ 4,56

  @caminho-feliz @precificacao
  Cenário: Sugestão de preço de venda por Margem Bruta Comercial Real
    Dado que uma ficha técnica possui custo por porção de R$ 10,00
    Quando aplico a estratégia de Margem Bruta Comercial Real com meta de 60%
    Então o preço de venda sugerido deve ser calculado pela fórmula "Custo / (1 - Margem%)" resultando em R$ 25,00
    E a margem bruta real apurada sobre R$ 25,00 deve ser de 60,00%

  @regra-negocio @cardapio @deduplicacao
  Cenário: Planejamento de cardápio diário sem contagem dupla de receitas entre categorias
    Dado que estou autenticado no Backoffice como "nutricionista" na unidade "IND-01"
    E existe a receita "rec-12" com custo por porção de R$ 3,20
    Quando vinculo a receita "rec-12" tanto em "Pratos Principais" quanto em "Dietas" no plano de almoço para 550 PAX
    Então o motor de cálculo de cardápio deve deduplicar o ID "rec-12"
    E deve contabilizar R$ 3,20 apenas uma vez no custo por PAX
    E o custo total do dia para essa receita deve ser R$ 1.760,00

  @regra-negocio @semaforo-margem
  Esquema do Cenário: Classificação visual do Semáforo de Margem Bruta (Regra dos 3 Segundos)
    Dado que um cardápio planejado possui receita contratada e custo operacional apurados
    Quando a margem bruta percentual calculada for <margem_pct>%
    Então o semáforo de margem deve exibir a cor "<cor_esperada>" e o status "<status_esperado>"

    Exemplos:
      | margem_pct | cor_esperada | status_esperado                |
      | 62.50      | emerald      | Saudável (> 55%)               |
      | 55.01      | emerald      | Saudável (> 55%)               |
      | 55.00      | amber        | Atenção Preventiva (30% a 55%) |
      | 42.00      | amber        | Atenção Preventiva (30% a 55%) |
      | 30.00      | amber        | Atenção Preventiva (30% a 55%) |
      | 29.99      | rose         | Compressão Crítica (< 30%)     |
      | 12.00      | rose         | Compressão Crítica (< 30%)     |

  @regra-negocio @semaforo-cmv
  Esquema do Cenário: Classificação visual do Semáforo de CMV (Custo de Mercadoria Vendida)
    Dado que o indicador de CMV da unidade está sendo consolidado no painel financeiro
    Quando o percentual de CMV apurado for <cmv_pct>%
    Então o semáforo de CMV deve exibir a cor "<cor_esperada>"

    Exemplos:
      | cmv_pct | cor_esperada |
      | 28.00   | emerald      |
      | 32.00   | emerald      |
      | 32.01   | amber        |
      | 36.00   | amber        |
      | 36.01   | rose         |

  @sincronizacao @custos
  Cenário: Recálculo dinâmico de fichas técnicas após atualização de custo unitário no almoxarifado
    Dado que a ficha técnica "Strogonoff de Frango" utiliza "Peito de Frango" registrado a R$ 18,00/kg
    Quando uma nova entrada de estoque atualiza o custo médio ponderado do "Peito de Frango" para R$ 22,00/kg
    Então a ficha técnica deve recalcular automaticamente seu custo total e custo por porção
    E deve atualizar o preço sugerido mantendo a margem alvo configurada
