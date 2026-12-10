# language: pt
Funcionalidade: Estoque, Kardex PVPS (ANVISA) e Importação de XML NF-e
  Como Estoquista ou Financeiro da Bondegusto Refeições Coletivas
  Quero controlar lotes por data de validade (PVPS), ponto de ressuprimento e importação de notas fiscais XML
  Para evitar perdas sanitárias, rupturas de estoque e divergências de custo médio

  Contexto:
    Dado que estou autenticado no Backoffice com perfil autorizado ("estoquista" ou "admin")
    E a data de referência operacional do sistema é "2026-12-07"

  @caminho-feliz @pvps
  Cenário: Baixa automática de estoque respeitando a ordem cronológica PVPS (Primeiro que Vence, Primeiro que Sai)
    Dado que o insumo "Filé de Peito de Frango" possui os seguintes lotes ativos:
      | lote     | marca  | saldo_kg | custo_unit | validade   |
      | LOTE-B   | Aurora | 30.00    | 19.50      | 2026-12-20 |
      | LOTE-A   | Natto  | 15.00    | 18.00      | 2026-12-10 |
      | LOTE-C   | Seara  | 25.00    | 20.00      | 2027-01-15 |
    Quando realizo uma requisição de saída de 25.00 kg para a produção do dia
    Então o sistema deve consumir primeiramente 15.00 kg do "LOTE-A" (validade 2026-12-10), zerando e marcando como "esgotado"
    E deve consumir os 10.00 kg restantes do "LOTE-B" (validade 2026-12-20), deixando saldo de 20.00 kg
    E o "LOTE-C" deve permanecer intacto com 25.00 kg
    E a falta remanescente ("remainingShortage") deve ser 0

  @excecao @pvps @ruptura
  Cenário: Baixa de estoque superior ao saldo físico disponível registra falta remanescente sem negativar lotes
    Dado que o insumo "Arroz Tipo 1" possui apenas um lote ativo com saldo de 12.00 kg
    Quando solicito a baixa de 20.00 kg
    Então o lote deve ser zerado e marcado como "esgotado"
    E o total efetivamente consumido deve ser 12.00 kg
    E a falta remanescente ("remainingShortage") deve ser de 8.00 kg

  @regra-negocio @validade @rdc216
  Esquema do Cenário: Classificação de status sanitário e ponto de pedido de insumos perecíveis
    Dado que um insumo perecível possui saldo atual de <saldo> kg e estoque mínimo de <minimo> kg
    E sua data de validade mais próxima vence em <dias_para_vencer> dias
    Quando o motor de regras de estoque avalia o item
    Então o status operacional atribuído deve ser "<status_esperado>"

    Exemplos:
      | saldo | minimo | dias_para_vencer | status_esperado |
      | 50    | 10     | -1               | vencido         |
      | 5     | 10     | -2               | vencido         |
      | 8     | 10     | 3                | baixo           |
      | 10    | 10     | 20               | baixo           |
      | 25    | 10     | 7                | vencendo        |
      | 25    | 10     | 0                | vencendo        |
      | 25    | 10     | 8                | normal          |

  @caminho-feliz @custo-medio
  Cenário: Cálculo de Custo Médio Ponderado entre múltiplos lotes ativos
    Dado que um insumo possui 10.00 kg a R$ 20,00/kg e 30.00 kg a R$ 24,00/kg
    Quando o sistema calcula o custo médio ponderado do estoque
    Então o valor unitário médio deve ser R$ 23,00/kg
    E o valor patrimonial total imobilizado deve ser R$ 920,00

  @caminho-feliz @nfe-xml
  Cenário: Importação de XML de NF-e SEFAZ com preservação de múltiplos rastros (<rastro>) para PVPS
    Dado que possuo um arquivo XML válido de NF-e número "000145890" emitido por "Frigorífico Boi Bom"
    E o XML contém o item "COXAO MOLE BOVINO RESFRIADO" (40 kg a R$ 34,90/kg) dividido em dois blocos "<rastro>" com validades distintas
    Quando submeto o XML ao parser de importação de NF-e
    Então os metadados da nota ("000145890" e fornecedor) devem ser extraídos corretamente
    E o insumo deve ser categorizado automaticamente como "carnes" e tipo "alimento"
    E os dois lotes devem ser ordenados pela data de validade mais próxima para rastreabilidade PVPS

  @excecao @nfe-xml
  Cenário: Rejeição segura de XML malformado ou sem itens na importação de NF-e
    Dado que submeto um conteúdo XML corrompido ou sem tags "<det>"
    Quando o parser processa o arquivo
    Então nenhum insumo deve ser criado na lista de retorno
    E uma mensagem de alerta descritiva deve ser registrada em "warnings"
