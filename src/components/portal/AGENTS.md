# Portal

- Portal email extra attachments are shared private Storage objects gated to admin/comum/administradoras; load saved bytes before the existing validated send flow and block sending when listing or downloading fails, so attachments persist across accounts without silent omissions.
- Portal access Cc is stored on portal_acessos and re-read under sender RLS; editor and server share portal-email-cc validation. Group sends use only the principal contract's Cc to preserve a single envelope and avoid distributing group credentials to member recipients.
- The "Aceso Portal Empresa" screen opens for the executivo role in read-only mode: shared Portal attachments and the Portal email model are readable by executivo, while every write (credentials, attachments, sending) stays admin/comum/administradoras, so the screen can be consulted without any chance of changing a company's access.
