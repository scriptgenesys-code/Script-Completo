# Notificações por e-mail do AjaModular

1. No projeto de avisos do Apps Script, cole `EmailAlerts.gs` no editor. Em **Configurações do projeto**, exiba o manifesto e substitua o conteúdo de `appsscript.json` pelo de `EmailAlerts.manifest.json`. O manifesto habilita o serviço avançado do Gmail e limita as permissões do Gmail ao envio e aos metadados.
2. Em **Configurações do projeto → Propriedades do script**, defina `AJA_EMAIL_TOKEN` com uma senha privada. Use exatamente o mesmo valor no AjaModular. Guarde a senha fora do GitHub.
3. Implante como **App da Web**, executado pela sua conta. Se a política da sua conta permitir, selecione **Qualquer pessoa** no acesso, pois o favorito envia a requisição sem cookies de login. O serviço exige a chave antes de aceitar qualquer envio. Autorize o envio de e-mail na sua conta.
4. Abra o favorito na Genesys. Em **Organizar menu → Notificações por e-mail**, preencha o e-mail de destino, a URL de implantação terminada em `/exec` e a chave. Use **Enviar e-mail de teste**. Ao marcar a opção e clicar em **Salvar**, os próximos atendimentos observados passam a gerar avisos.

O serviço recebe o endereço de destino, o tipo de aviso, o canal e uma chave de deduplicação derivada por hash. O e-mail contém apenas o canal e a hora. O serviço aceita até cinco testes e cem mensagens no total por dia, sujeitos à cota do Apps Script.

Envie dois testes seguidos para conferir se aparecem na mesma conversa no Gmail. O primeiro envio abre a conversa para o destinatário. O serviço abre uma nova após sete dias entre avisos ou ao atingir 99 mensagens na conversa.
