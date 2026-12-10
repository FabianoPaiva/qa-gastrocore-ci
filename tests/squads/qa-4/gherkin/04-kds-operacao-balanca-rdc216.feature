# language: pt
Funcionalidade: KDS Chão de Fábrica (Dark-First) — Fila por Praça, POP sem R$, Balança e Termometria RDC 216
  Como Cozinheiro Líder ou Operadora de Balança/Copa
  Quero visualizar a fila de produção por praça, consultar o POP escalonado sem valores financeiros e registrar temperaturas
  Para executar a produção com segurança sanitária e sem exposição de dados sigilosos

  Contexto:
    Dado que estou autenticado no Terminal KDS Chão de Fábrica com um perfil operacional de cozinha
    E o tema visual ativo do terminal é Dark-First

  @caminho-feliz @kds-fila
  Cenário: Avanço de status de preparo (Bump de Tickets) na linha de produção KDS
    Dado que existe um prato "Arroz Branco Soltinho" na praça "quente" com status inicial "a_iniciar"
    Quando aciono o início do preparo no card do KDS
    Então o status do prato deve mudar para "preparando" e o cronômetro decorrido deve iniciar
    Quando aciono a conclusão do preparo
    Então o status do prato deve mudar para "pronto"

  @regra-negocio @kds-pop @escalonamento
  Cenário: Escalonamento automático de ingredientes e cubas GN no POP operacional sem valores em R$
    Dado que seleciono a receita "Estrogonofe de Carne" (rendimento base 100 porções, porção 180g)
    E o cardápio do dia na unidade "IND-01" prevê 550 PAX
    Quando abro o Procedimento Operacional Padrão (POP) no KDS
    Então o fator de escala aplicado deve ser 5.5x
    E o peso total estimado deve ser 99.0 kg distribuídos em "22 GN 1/1"
    E a lista de ingredientes deve exibir apenas pesos brutos e líquidos em kg/un
    E nenhum valor monetário em "R$" ou custo unitário deve ser exibido na tela

  @regra-negocio @termometria @rdc216 @cadeia-fria
  Esquema do Cenário: Validação sanitária de temperatura na Cadeia Fria (ANVISA RDC 216)
    Dado que acesso a Estação de Auditoria Térmica no KDS
    Quando seleciono o equipamento "<equipamento>" e registro a temperatura de <temperatura> °C
    Então o resultado da validação deve ser "<resultado>"

    Exemplos:
      | equipamento                            | temperatura | resultado     |
      | Câmara Fria 01 (Proteínas)             | 3.5         | Conforme      |
      | Câmara Fria 01 (Proteínas)             | 4.0         | Conforme      |
      | Câmara Fria 01 (Proteínas)             | 4.1         | Não Conforme  |
      | Câmara Fria 01 (Proteínas)             | 8.0         | Não Conforme  |
      | Câmara Fria 02 (Hortifrúti & Lácteos)  | 5.0         | Conforme      |
      | Câmara Fria 02 (Hortifrúti & Lácteos)  | 5.1         | Não Conforme  |
      | Balcão Refrigerado Saladas             | 4.5         | Conforme      |
      | Balcão Refrigerado Saladas             | 6.0         | Não Conforme  |

  @regra-negocio @termometria @rdc216 @cadeia-quente
  Esquema do Cenário: Validação sanitária de temperatura na Cadeia Quente (ANVISA RDC 216)
    Dado que acesso a Estação de Auditoria Térmica no KDS
    Quando seleciono o equipamento "<equipamento>" e registro a temperatura de <temperatura> °C
    Então o resultado da validação deve ser "<resultado>"

    Exemplos:
      | equipamento                      | temperatura | resultado     |
      | Balcão Térmico / Banho-Maria     | 60.0        | Conforme      |
      | Balcão Térmico / Banho-Maria     | 68.0        | Conforme      |
      | Balcão Térmico / Banho-Maria     | 59.9        | Não Conforme  |
      | Expedição Hot Box Transportada   | 65.0        | Conforme      |
      | Expedição Hot Box Transportada   | 64.9        | Não Conforme  |
      | Expedição Hot Box Transportada   | 58.0        | Não Conforme  |

  @caminho-feliz @balanca @desperdicio
  Cenário: Registro de sobra limpa e resto-ingesta na balança do KDS com estimativa de refeições perdidas
    Dado que acesso a Estação de Balança de Desperdício no KDS
    Quando registro 12.0 kg na categoria "resto_ingesto" com porção média de 400g
    Então o sistema deve calcular que o desperdício equivale a 30 refeições perdidas
    E deve gravar o registro sem exibir o prejuízo financeiro em R$ para o operador de chão de fábrica
