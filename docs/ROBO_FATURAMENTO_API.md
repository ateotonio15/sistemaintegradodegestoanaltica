# API de faturamento do SIGA

Quatro funções servidor-a-servidor usam HMAC-SHA256 com `ROBO_FATURAMENTO_SECRET`. As gravações usam o usuário fixo configurado em `ROBO_FATURAMENTO_USUARIO` (`j.victor`), que precisa existir e ter papel Financeiro ou Admin. Quem chama a API nunca escolhe o usuário. A `siga-api` permanece somente leitura.

## Endpoints

Configure no chamador `SIGA_FUNCTIONS_URL` com o endereço das funções do SIGA.

- `POST ${SIGA_FUNCTIONS_URL}/robo-iniciar-faturamento` — JSON
- `POST ${SIGA_FUNCTIONS_URL}/robo-anexar-faturamento` — multipart/form-data
- `POST ${SIGA_FUNCTIONS_URL}/robo-gerar-relatorio-cliente` — JSON
- `GET ${SIGA_FUNCTIONS_URL}/robo-listar-anexos-faturamento` — query string

## Autenticação

| Header | Valor |
|---|---|
| `X-Siga-Client` | `robo-faturamento` |
| `X-Siga-Timestamp` | Unix em segundos; tolerância de ±5 minutos |
| `X-Siga-Signature` | `v1=<hex do HMAC-SHA256>` |
| `X-Correlation-Id` | opcional, até 100 caracteres; devolvido na resposta |

Texto canônico, separado por `\n`:

```text
<timestamp>
<MÉTODO>
<caminho a partir do nome da função + query string exatamente como enviada>
<sha256 hex do corpo bruto>
```

Para GET, o corpo é vazio e seu SHA-256 é `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.

## 1. Iniciar faturamento

`POST /robo-iniciar-faturamento`, com `Content-Type: application/json`.

```json
{
  "codigo_contrato": "2194",
  "cnpj": "18145858000100",
  "competencia_movimentacao": "2026-11",
  "periodo": "25-30"
}
```

- `periodo` é opcional; se houver mais de uma movimentação, a resposta 409 traz `periodos` para permitir uma nova chamada específica.
- Empresa, CNPJ e movimentação são localizados pelas mesmas rotinas das demais funções.
- Antes de iniciar, valida data de emissão, data de vencimento e confirmação da configuração financeira, como o botão da tela.
- A gravação usa o usuário fixo, replica para o grupo financeiro e registra a mesma auditoria do botão. Um início anterior nunca é sobrescrito.
- A notificação do Orbit ocorre somente quando inicia agora; falha do Orbit não altera a resposta nem desfaz o início.

Resposta 201 quando inicia agora; 200 quando já estava iniciado:

```json
{
  "financeiro_movimentacao_id": "uuid",
  "periodo": "25-30",
  "ja_iniciado": false,
  "iniciado_por_nome": "joao victor",
  "iniciado_em": "2026-12-09T16:18:00Z",
  "contratos_do_grupo": 1,
  "avisos": {
    "exige_po_pc": false,
    "envio_boleto_com_nota": false,
    "observacao": null,
    "retroativas": [
      { "valor_centavos": 12345, "descricao": "Retroativo de novembro" }
    ]
  },
  "correlation_id": "uuid"
}
```

| HTTP | code | Quando |
|---|---|---|
| 400 | PARAMETRO_INVALIDO | JSON, Content-Type ou campo inválido |
| 401 | NAO_AUTORIZADO | cliente, timestamp ou assinatura inválidos |
| 404 | EMPRESA_NAO_ENCONTRADA | contrato inexistente |
| 404 | MOVIMENTACAO_NAO_ENCONTRADA | competência/período inexistente |
| 405 | METODO_NAO_PERMITIDO | método diferente de POST |
| 409 | EMPRESA_AMBIGUA | contrato+CNPJ em mais de uma empresa |
| 409 | MOVIMENTACAO_AMBIGUA | mais de uma movimentação; inclui `periodos` |
| 422 | CNPJ_DIVERGENTE | CNPJ não confere com o contrato |
| 422 | CONFIG_FINANCEIRA_INCOMPLETA | inclui `faltantes: [...]`; nada é iniciado |
| 422 | BLOQUEADO_PELO_SIGA | regra do banco recusou o início |
| 500 | USUARIO_INVALIDO | usuário fixo ausente, inexistente ou sem Financeiro/Admin |
| 500 | NAO_CONFIGURADO / ERRO_INTERNO | configuração ou falha interna |

## 2. Anexar mensalidade

`POST /robo-anexar-faturamento`, multipart/form-data.

| Campo | Obrigatório | Regra |
|---|---|---|
| `codigo_contrato` | sim | contrato no SIGA |
| `cnpj` | sim | 14 dígitos; pontuação ignorada |
| `competencia_movimentacao` | sim | `YYYY-MM`, mês da movimentação |
| `periodo` | não | `DD-DD`, por exemplo `25-30` |
| `competencia_cobranca` | sim | `YYYY-MM`, preservada no anexo |
| `lote` | sim | identificador preservado no anexo |
| `arquivo` | sim | `.xlsx`, até 10 MB |

O anexo usa o mesmo caminho, grupo e regras de gravação da tela. `uploaded_by` recebe o usuário fixo e `origem` fica `normal`, como um upload manual. Lote e competência da cobrança continuam guardados. Se a gravação for recusada, o arquivo enviado é removido do armazenamento.

Resposta 201:

```json
{
  "anexo_id": "uuid",
  "financeiro_movimentacao_id": "uuid",
  "periodo": "25-30",
  "status_faturamento": "Faturado",
  "competencia_cobranca": "2026-12",
  "lote": "L-001",
  "compartilhado_grupo": false,
  "correlation_id": "uuid"
}
```

Erros específicos: 409 `ANEXO_DUPLICADO` (inclui `anexo_id`), 413 `ARQUIVO_GRANDE`, 415 `TIPO_NAO_ACEITO`, 422 `BLOQUEADO_PELO_SIGA` e 500 `FALHA_ARMAZENAMENTO`. Também valem os erros comuns de autenticação, parâmetros, empresa, CNPJ, movimentação e usuário fixo.

Esta função não gera o relatório do cliente; o chamador decide quando chamar a próxima função.

## 3. Gerar relatório do cliente

`POST /robo-gerar-relatorio-cliente`, JSON:

```json
{ "anexo_id": "uuid devolvido ao anexar" }
```

O original permanece intacto. O relatório é anexado na mesma movimentação, segue o grupo e aparece com autoria do usuário fixo, como na geração pela tela. Regerar a partir do mesmo anexo substitui somente o relatório derivado.

Resposta 201:

```json
{
  "relatorio_anexo_id": "uuid",
  "nome_arquivo": "FATURAMENTO EMPRESA EXEMPLO - DEZEMBRO2026.xlsx",
  "total_original": 1000,
  "total_relatorio": 1000,
  "substituiu_anterior": false,
  "correlation_id": "uuid"
}
```

| HTTP | code | Quando |
|---|---|---|
| 404 | ANEXO_NAO_ENCONTRADO | id inexistente |
| 415 | NAO_XLSX | anexo não é o `.xlsx` original |
| 422 | CONTRATO_NAO_SUPORTADO | contrato não é NÃO-PRORATA, INCLUSÃO nem INCLUSÃO/EXCLUSÃO |
| 422 | TOTAL_DIVERGENTE | pró-rata: Total Geral difere do original (`total_original`, `total_relatorio`) |
| 422 | TOTAIS_DIVERGENTES | conciliação bloqueou; `detail` e `diferenca` trazem o valor |
| 422 | EXCEL_INVALIDO / BLOQUEADO_PELO_SIGA | Excel fora do padrão ou gravação recusada |

## 4. Listar anexos

`GET /robo-listar-anexos-faturamento?codigo_contrato=2194&competencia_movimentacao=2026-11&periodo=25-30&cnpj=18145858000100`

- `periodo` e `cnpj` são opcionais.
- Não devolve URLs de download.
- Cada anexo traz `tipo`: `original` para Excel/PDF anexado ou `relatorio_cliente` para relatório gerado.
- `lote` e `competencia_cobranca` continuam disponíveis.

```json
{
  "data": [
    {
      "financeiro_movimentacao_id": "uuid",
      "periodo": "25-30",
      "anexos": [
        {
          "id": "uuid",
          "nome": "mensalidade.xlsx",
          "data": "2026-12-09T16:20:00Z",
          "origem": "normal",
          "tipo": "original",
          "lote": "L-001",
          "competencia_cobranca": "2026-12",
          "tamanho_bytes": 12345
        }
      ]
    }
  ],
  "correlation_id": "uuid"
}
```

## Formato de erro

Todos os erros usam `application/problem+json` com `title`, `status`, `code`, `detail` e `correlation_id`. Campos adicionais, como `periodos`, `faltantes`, `anexo_id` ou `diferenca`, aparecem quando indicados.

Cada chamada é registrada no log técnico do servidor com contrato, competência, período, lote e resultado, sem conteúdo do arquivo e sem secrets. Esse log não é exibido nas telas do SIGA.

## Exemplo completo em Python

```python
import hashlib
import hmac
import json
import os
import time

import requests
from requests_toolbelt.multipart.encoder import MultipartEncoder  # pip install requests-toolbelt

BASE = os.environ["SIGA_FUNCTIONS_URL"].rstrip("/")
SECRET = os.environ["ROBO_FATURAMENTO_SECRET"].encode()


def headers(method, path, body: bytes):
    ts = str(int(time.time()))
    canonical = f"{ts}\n{method}\n{path}\n{hashlib.sha256(body).hexdigest()}"
    signature = hmac.new(SECRET, canonical.encode(), hashlib.sha256).hexdigest()
    return {
        "X-Siga-Client": "robo-faturamento",
        "X-Siga-Timestamp": ts,
        "X-Siga-Signature": f"v1={signature}",
    }


def post_json(function, payload):
    path = f"/{function}"
    body = json.dumps(payload).encode()
    h = headers("POST", path, body) | {"Content-Type": "application/json"}
    return requests.post(f"{BASE}{path}", data=body, headers=h, timeout=120)


def iniciar(contrato, cnpj, competencia, periodo=None):
    payload = {
        "codigo_contrato": contrato,
        "cnpj": cnpj,
        "competencia_movimentacao": competencia,
    }
    if periodo:
        payload["periodo"] = periodo
    return post_json("robo-iniciar-faturamento", payload)


def anexar(caminho, contrato, cnpj, comp_mov, comp_cob, lote, periodo=None):
    campos = {
        "codigo_contrato": contrato,
        "cnpj": cnpj,
        "competencia_movimentacao": comp_mov,
        "competencia_cobranca": comp_cob,
        "lote": lote,
    }
    if periodo:
        campos["periodo"] = periodo
    with open(caminho, "rb") as arquivo:
        campos["arquivo"] = (
            os.path.basename(caminho),
            arquivo,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        multipart = MultipartEncoder(fields=campos)
        body = multipart.to_string()  # assina exatamente os bytes enviados
        h = headers("POST", "/robo-anexar-faturamento", body) | {
            "Content-Type": multipart.content_type
        }
        return requests.post(
            f"{BASE}/robo-anexar-faturamento", data=body, headers=h, timeout=60
        )


def listar(contrato, competencia, periodo=None):
    path = (
        f"/robo-listar-anexos-faturamento?codigo_contrato={contrato}"
        f"&competencia_movimentacao={competencia}"
    )
    if periodo:
        path += f"&periodo={periodo}"
    return requests.get(BASE + path, headers=headers("GET", path, b""), timeout=30)


inicio = iniciar("2194", "18145858000100", "2026-11", "25-30")
print(inicio.status_code, inicio.json())

if inicio.status_code in (200, 201):
    original = anexar(
        "mensalidade.xlsx", "2194", "18145858000100",
        "2026-11", "2026-12", "L-001", "25-30"
    )
    print(original.status_code, original.json())
    if original.status_code == 201:
        relatorio = post_json(
            "robo-gerar-relatorio-cliente",
            {"anexo_id": original.json()["anexo_id"]},
        )
        print(relatorio.status_code, relatorio.json())
```

## Dados de cobrança nas respostas

`robo-listar-anexos-faturamento` (cada item de `data`) e `robo-iniciar-faturamento` (200/201) incluem `tipo_cobranca` (valor exato de `empresas.tipo_financeiro`, ou `null` se vazio), `empresa` (`codigo_contrato`, `cnpj` só dígitos, `razao_social`) e `possui_coparticipacao` (`empresas.tem_coparticipacao`). Não há campo de taxa de adesão fora do tipo de cobrança, por isso `cobra_taxa_adesao` não é enviado.
