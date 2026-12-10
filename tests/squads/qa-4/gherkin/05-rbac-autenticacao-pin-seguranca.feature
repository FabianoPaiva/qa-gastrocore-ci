# language: pt
Funcionalidade: Segurança, Autenticação por PIN, Cooldown e Matriz RBAC Dual-Shell
  Como Administrador de Segurança e QA do GastroCore ERP
  Quero garantir que os perfis operacionais respeitem a segregação Dual-Shell, limites de tentativa de PIN e restrições financeiras
  Para impedir vazamento de custos/margens e acessos não autorizados

  @seguranca @pin @caminho-feliz
  Cenário: Autenticação rápida via PIN operacional cadastrado para perfis do sistema
    Dado que estou na tela de acesso rápido por PIN do Terminal KDS
    Quando informo o PIN operacional válido de um perfil cadastrado em defaultUsers
    Então devo ser autenticado com o ID, nome e papel ("role") correspondentes àquele perfil

  @seguranca @pin @rate-limit @cooldown
  Cenário: Bloqueio temporário (Cooldown de 60 segundos) após 5 tentativas consecutivas de PIN inválido
    Dado que estou na tela de login por PIN sem bloqueios ativos
    Quando submeto 4 vezes seguidas um PIN inválido não cadastrado
    Então o sistema deve exibir erro de PIN não reconhecido sem ativar o bloqueio de tempo
    Quando submeto pela 5ª vez consecutiva o PIN inválido
    Então o sistema deve ativar o bloqueio por 60 segundos
    E na 6ª tentativa (mesmo com o PIN válido de um perfil operacional) o acesso deve ser bloqueado informando o tempo de espera em segundos

  @seguranca @master-admin
  Cenário: Contas Master Admin (isMasterAdmin) nunca autenticam via PIN operacional
    Dado que existe uma conta administrativa global com "isMasterAdmin = true" e PIN associado
    Quando tento autenticar utilizando esse PIN no teclado rápido do KDS
    Então a autenticação deve ser recusada com erro de PIN não reconhecido
    E contas Master Admin não devem aparecer na lista rápida de operadores da unidade

  @seguranca @rbac @dual-shell
  Cenário: Isolamento estrito Dual-Shell para perfis de Chão de Fábrica (cozinheiro e atendente)
    Dado que o operador autenticado possui papel "cozinheiro" ou "atendente"
    Quando o sistema avalia suas capacidades RBAC ("getRoleCapabilities")
    Então "isFloorOnlyRole" deve ser verdadeiro
    E "canViewFinancials" deve ser falso (zero exibição de R$, CMV ou Margem)
    E "canExportReports" deve ser falso
    E "canManageSettings" e "canManageUnits" devem ser falsos
    E o botão de navegação para o Backoffice Administrativo deve permanecer oculto/bloqueado

  @seguranca @rbac @gestao
  Cenário: Segregação de permissões entre Estoquista, Nutricionista, Financeiro e Admin
    Dado a matriz padrão de permissões RBAC do GastroCore ERP
    Quando verifico as permissões de cada perfil administrativo/técnico
    Então o "estoquista" pode editar estoque ("canEditInventory = true"), mas não pode ver custos financeiros ("canViewFinancials = false")
    E a "nutricionista" pode editar fichas técnicas e cardápios ("canEditRecipes = true", "canEditMenu = true") e ver custos/CMV ("canViewFinancials = true")
    E o "financeiro" pode visualizar custos e alternar entre unidades ("canSwitchUnits = true"), mas não pode gerenciar unidades ("canManageUnits = false")
    E apenas o "admin" possui permissão para gerenciar unidades ("canManageUnits = true")
