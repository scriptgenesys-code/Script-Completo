# Notificações por e-mail do AjaModular

1. Crie um projeto **separado** do registro de acessos no Google Apps Script e cole o conteúdo de `EmailAlerts.gs` no editor.
2. Em **Configurações do projeto → Propriedades do script**, defina `AJA_EMAIL_TOKEN` com uma chave aleatória de pelo menos 32 caracteres, usando letras, números, hífen ou sublinhado. Guarde a chave fora do GitHub.
3. Implante como **App da Web**, executado pela sua conta. Se a política da sua conta permitir, selecione **Qualquer pessoa** no acesso, pois o favorito envia a requisição sem cookies de login. O serviço exige a chave antes de aceitar qualquer envio. Autorize o envio de e-mail na sua conta.
4. Abra o favorito na Genesys. Em **Organizar menu → Notificações por e-mail**, preencha o e-mail de destino, a URL de implantação terminada em `/exec` e a chave. Use **Enviar e-mail de teste**. Ao marcar a opção e clicar em **Salvar**, os próximos atendimentos observados passam a gerar avisos.

O serviço recebe o endereço de destino, o tipo de aviso, o canal e uma chave de deduplicação derivada por hash. O e-mail contém apenas o canal e a hora. O serviço aceita até cinco testes e cem mensagens no total por dia, sujeitos à cota do Apps Script.
