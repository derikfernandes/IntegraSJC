#!/usr/bin/env python3
"""Carga fiel, normalização, ontologia, classificação e cruzamento.

Não inventa dados. Relação documentada = a planilha declara.
Relação inferida = proximidade de fenômeno sem declaração de equivalência.
"""
from __future__ import annotations

import json
import re
import unicodedata
from collections import Counter, defaultdict
from datetime import date, datetime
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "data" / "sources"
RAW = ROOT / "data" / "raw"
KNOW = ROOT / "data" / "knowledge"
GENERATED_AT = "2026-12-18"
ONTOLOGY_VERSION = "0.1.0"

FILES = {
    "iegm": "Base IEGM - 2024 _ 2025.xlsx",
    "iso": "Indicadores SJC (PIT 2026).xlsx",
    "seqv": "SEQV - Ciclo 3 - BSC - Controle (10-09-2025).xlsx",
    "ppa": "Sistema da URBAM - Indicadores_PPA_2026_2029.xlsx",
}

ORG_ALIASES = {
    "sec": ("org:sec", "SEC", "Secretaria de Educação e Cidadania", "secretaria"),
    "sgaf": ("org:sgaf", "SGAF", "Secretaria de Gestão Administrativa e Finanças", "secretaria"),
    "ss": ("org:ss", "SS", "Secretaria de Saúde", "secretaria"),
    "smc": ("org:smc", "SMC", "Secretaria de Manutenção da Cidade", "secretaria"),
    "cgm": ("org:cgm", "CGM", "Controladoria Geral do Município", "orgao"),
    "sepac": ("org:sepac", "SEPAC", "Secretaria de Proteção e Apoio ao Cidadão", "secretaria"),
    "semob": ("org:semob", "SEMOB", "Secretaria de Mobilidade", "secretaria"),
    "seurbs": ("org:seurbs", "SEURBS", "Secretaria de Urbanismo e Sustentabilidade", "secretaria"),
    "saj": ("org:saj", "SAJ", "Secretaria de Assuntos Jurídicos", "secretaria"),
    "sgo": ("org:sgo", "SGO", "SGO", "secretaria"),
    "side": ("org:side", "SIDE", "Secretaria de Desenvolvimento Econômico", "secretaria"),
    "sasc": ("org:sasc", "SASC", "Secretaria de Apoio Social ao Cidadão", "secretaria"),
    "sg": ("org:sg", "SG", "Secretaria de Governança", "secretaria"),
    "seqv": ("org:seqv", "SEQV", "Secretaria de Esporte e Qualidade de Vida", "secretaria"),
    "pit": ("org:pit", "PIT", "PIT", "orgao"),
    "shrf": ("org:shrf", "SHRF", "SHRF", "secretaria"),
    "sabesp": ("org:sabesp", "SABESP", "SABESP", "concessionaria"),
    "urbam": ("org:urbam", "URBAM", "URBAM", "empresa_publica"),
    "edp": ("org:edp", "EDP", "EDP", "concessionaria"),
    "comgas": ("org:comgas", "COMGAS", "COMGAS", "concessionaria"),
    "fccr": ("org:fccr", "FCCR", "Fundação Cultural Cassiano Ricardo", "fundacao"),
    "so": ("org:so", "SO", "SO", "secretaria"),
    "compdec": ("org:compdec", "COMPDEC", "COMPDEC / Defesa Civil", "orgao"),
    "fipe": ("org:fipe", "FIPE", "FIPE", "orgao_externo"),
    "agencia ambiental": ("org:agencia-ambiental", "Agência Ambiental", "Agência Ambiental", "orgao_externo"),
    "camara": ("org:camara", "Câmara", "Câmara Municipal de São José dos Campos", "poder_legislativo"),
    "ipsm": ("org:ipsm", "IPSM", "Instituto de Previdência do Servidor Municipal", "instituto"),
    "fhas": ("org:fhas", "FHAS", "Fundação Hélio Augusto de Souza", "fundacao"),
    "ss / sasc": ("org:ss-sasc", "SS / SASC", "SS / SASC", "secretaria"),
    "ss/sasc": ("org:ss-sasc", "SS / SASC", "SS / SASC", "secretaria"),
    "gabinete do prefeito": ("org:gabinete", "Gabinete", "Gabinete do Prefeito", "orgao"),
    "gestao de obras": ("org:gestao-obras", "Gestão de Obras", "Gestão de Obras (código 35 na aba de leitura do PPA)", "secretaria"),
}

PPA_SECRETARIA_CODE = {
    "01": "camara",
    "03": "ipsm",
    "04": "fccr",
    "05": "gabinete do prefeito",
    "10": "sg",
    "15": "saj",
    "20": "sgaf",
    "30": "seurbs",
    "35": "gestao de obras",
    "40": "sec",
    "45": "seqv",
    "50": "sasc",
    "51": "fhas",
    "55": "smc",
    "60": "ss",
    "65": "semob",
    "70": "side",
    "75": "sepac",
    "80": "sgaf",
    "90": "shrf",
}

ISO_SEGMENT_THEME = {
    "Transporte": ("tema:mobilidade", "subtema:transporte"),
    "Economia": ("tema:economia", "subtema:economia"),
    "Energia": ("tema:energia", "subtema:energia"),
    "Meio Ambiente e mudanças climáticas": ("tema:meio-ambiente", "subtema:clima-e-ambiente"),
    "Habitação": ("tema:habitacao", "subtema:habitacao"),
    "População e condições sociais": ("tema:condicoes-sociais", "subtema:populacao"),
    "Resíduos sólidos": ("tema:meio-ambiente", "subtema:residuos"),
    "Planejamento urbano": ("tema:planejamento-urbano", "subtema:planejamento-urbano"),
    "Finanças": ("tema:financas", "subtema:financas"),
    "Segurança": ("tema:seguranca", "subtema:seguranca"),
    "Governança": ("tema:governanca", "subtema:governanca"),
    "Educação": ("tema:educacao", "subtema:educacao"),
    "Saúde": ("tema:saude", "subtema:saude"),
    "Água": ("tema:saneamento", "subtema:agua"),
    "Agricultura local urbana e segurança alimentar": ("tema:alimentacao", "subtema:agricultura"),
    "Esgotos": ("tema:saneamento", "subtema:esgoto"),
    "Esporte e cultura": ("tema:esporte-cultura", "subtema:esporte-cultura"),
    "Telecomunicação": ("tema:tecnologia", "subtema:telecomunicacao"),
    "Recreação": ("tema:esporte-cultura", "subtema:recreacao"),
}

IEGM_GROUP_THEME = {
    "i-Educ": "tema:educacao",
    "i-Saúde": "tema:saude",
    "i-Fiscal": "tema:financas",
    "i-Amb": "tema:meio-ambiente",
    "i-Plan": "tema:planejamento",
    "i-Cidade": "tema:cidade",
    "i-Gov TI": "tema:tecnologia",
}

PPA_PROGRAM_THEME = {
    "0001": "tema:governanca",
    "0002": "tema:governanca",
    "0003": "tema:governanca",
    "0004": "tema:planejamento",
    "0005": "tema:governanca",
    "0006": "tema:educacao",
    "0007": "tema:habitacao",
    "0008": "tema:esporte-cultura",
    "0009": "tema:condicoes-sociais",
    "0010": "tema:cidade",
    "0011": "tema:saude",
    "0012": "tema:mobilidade",
    "0013": "tema:economia",
    "0014": "tema:seguranca",
    "0015": "tema:financas",
    "0016": "tema:habitacao",
    "16": "tema:habitacao",
    "2001": "tema:governanca",
    "3001": "tema:previdencia",
    "3003": "tema:previdencia",
    "3004": "tema:previdencia",
    "4001": "tema:esporte-cultura",
    "4005": "tema:esporte-cultura",
    "4006": "tema:esporte-cultura",
    "4007": "tema:esporte-cultura",
    "4008": "tema:esporte-cultura",
    "5000": "tema:educacao",
}

ANOMALOUS = {
    "ind:iso37120:05.04": "Resultado 2025 = 84,83 após 15,17 em 2023 e 2024. Bloqueado para análise.",
    "ind:iso37120:06.02": "Taxas de sobrevivência acima de 100 em 2023–2025. Bloqueado para análise.",
    "ind:iso37120:06.03": "Taxa de sobrevivência 2025 = 106,75. Bloqueado para análise.",
    "ind:iso37120:06.06": "Série 11.788,93 / 853,37 / 894,75. Bloqueado para análise.",
    "ind:iso37120:07.01": "Resultado 2025 = 0,28 após 31,08 e 35,12. Bloqueado para análise.",
    "ind:iso37120:08.09": "Três anos 'Não Atingido' com status 'Melhorou'. Bloqueado para análise.",
    "ind:iso37122:16.01": "Resultado 2025 = 1.528 em indicador de porcentagem. Bloqueado para análise.",
    "ind:iso37120:23.01": "Título, metodologia e série de resultados contradizem-se. Bloqueado para análise.",
}


def slug(text: str) -> str:
    t = unicodedata.normalize("NFKD", str(text or ""))
    t = "".join(ch for ch in t if not unicodedata.combining(ch))
    t = re.sub(r"[^a-zA-Z0-9]+", "-", t.lower()).strip("-")
    return t or "sem-nome"


def jsonable(v):
    if v is None:
        return None
    if isinstance(v, datetime):
        return v.isoformat()
    if isinstance(v, date):
        return v.isoformat()
    if isinstance(v, float) and v.is_integer():
        return int(v) if abs(v) < 1e15 else v
    if isinstance(v, (str, int, float, bool)):
        return v
    return str(v)


def cell_pair(ws_f, ws_v, r, c):
    raw = ws_f.cell(r, c).value
    cached = ws_v.cell(r, c).value
    formula = raw if isinstance(raw, str) and str(raw).startswith("=") else None
    value = cached if cached is not None else (None if formula else raw)
    return {
        "value": jsonable(value),
        "formula": formula,
        "raw": jsonable(raw) if not formula else formula,
    }


def iso_code(value) -> tuple[str, str]:
    if value is None:
        return "", "vazio"
    if isinstance(value, datetime):
        d, m, y = value.day, value.month, value.year
        if y == 2025:
            return f"{d:02d}.{m:02d}", "data_excel_dd.mm_ano_2025"
        return f"{d:02d}.{m:02d}.{str(y)[-2:]}", "data_excel_dd.mm.yy"
    s = str(value).strip()
    parts = s.split(".")
    if parts and all(p.isdigit() for p in parts):
        if len(parts[0]) == 1:
            parts[0] = parts[0].zfill(2)
        return ".".join(parts), "texto"
    return s, "texto"


def normalize_title(text: str) -> str:
    t = unicodedata.normalize("NFKD", str(text or ""))
    t = "".join(ch for ch in t if not unicodedata.combining(ch)).lower()
    t = re.sub(r"\(indicador[^)]*\)", " ", t)
    t = re.sub(r"\(indicadores? de perfil[^)]*\)", " ", t)
    t = t.replace("quilometros", "km").replace("quilómetros", "km")
    t = re.sub(r"[^a-z0-9]+", " ", t)
    return re.sub(r"\s+", " ", t).strip()


def mark_iso(desc: str) -> str | None:
    d = (desc or "").lower()
    for key, label in [
        ("indicador do núcleo", "nucleo"),
        ("indicador essencial", "essencial"),
        ("indicador de apoio", "apoio"),
        ("indicador de perfil", "perfil"),
        ("indicadores de perfil", "perfil"),
        ("indicador de suporte", "suporte"),
    ]:
        if key in d:
            return label
    return None


def org_key(name: str | None) -> str | None:
    if not name:
        return None
    s = unicodedata.normalize("NFKD", str(name))
    s = "".join(ch for ch in s if not unicodedata.combining(ch))
    s = re.sub(r"\s+", " ", s).strip().lower()
    s = s.replace("\n", " ")
    if not s:
        return None
    if s.startswith("compdec"):
        return "compdec"
    if "camara" in s:
        return "camara"
    if "previdencia" in s or s == "ipsm":
        return "ipsm"
    if "cassiano" in s or s == "fccr":
        return "fccr"
    if "helio augusto" in s or "fundacao helio" in s:
        return "fhas"
    if s.startswith("sg ") or s.startswith("sg(") or s == "sg":
        return "sg"
    if "ss / sasc" in s or "ss/sasc" in s:
        return "ss / sasc"
    token = s.split(" - ")[0].split("(")[0].strip()
    token = token.replace("ss ", "ss").strip()
    aliases = {
        "sec": "sec",
        "sgaf": "sgaf",
        "ss": "ss",
        "smc": "smc",
        "cgm": "cgm",
        "sepac": "sepac",
        "semob": "semob",
        "seurbs": "seurbs",
        "saj": "saj",
        "sgo": "sgo",
        "side": "side",
        "sasc": "sasc",
        "sg": "sg",
        "seqv": "seqv",
        "pit": "pit",
        "shrf": "shrf",
        "sabesp": "sabesp",
        "urbam": "urbam",
        "edp": "edp",
        "comgas": "comgas",
        "fccr": "fccr",
        "so": "so",
        "fipe": "fipe",
        "agencia ambiental": "agencia ambiental",
        "gabinete": "gabinete do prefeito",
        "gestao de obras": "gestao de obras",
    }
    if token in aliases:
        return aliases[token]
    for k in aliases:
        if token.startswith(k):
            return aliases[k]
    return token


def dump(path: Path, obj, pretty=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2 if pretty else None)
        f.write("\n")


def load_wb(name, data_only):
    return openpyxl.load_workbook(SRC / name, data_only=data_only)


def import_all():
    records = []
    sheets_meta = []

    # IEGM
    wf, wv = load_wb(FILES["iegm"], False), load_wb(FILES["iegm"], True)
    ws_f, ws_v = wf.active, wv.active
    headers = [ws_f.cell(1, c).value for c in range(1, 31)]
    n = 0
    for r in range(2, ws_f.max_row + 1):
        if ws_f.cell(r, 1).value is None:
            continue
        fields = {}
        for c, h in enumerate(headers, 1):
            if h is None and all(ws_f.cell(r, cc).value is None for cc in range(c, 31)):
                break
            key = str(h) if h else f"col_{c}"
            fields[key] = cell_pair(ws_f, ws_v, r, c)
        rec_id = f"reg:iegm:base-com-respostas:{r}"
        records.append(
            {
                "id": rec_id,
                "file": FILES["iegm"],
                "sheet": "BASE COM RESPOSTAS",
                "row": r,
                "instrument": "iegm",
                "raw": {k: v["value"] for k, v in fields.items()},
                "formulas": {k: v["formula"] for k, v in fields.items() if v["formula"]},
            }
        )
        n += 1
    sheets_meta.append({"file": FILES["iegm"], "sheet": "BASE COM RESPOSTAS", "rows": n})

    # ISO
    wf, wv = load_wb(FILES["iso"], False), load_wb(FILES["iso"], True)
    for sheet in wf.sheetnames:
        ws_f, ws_v = wf[sheet], wv[sheet]
        headers = [ws_f.cell(1, c).value for c in range(1, ws_f.max_column + 1)]
        n = 0
        start = 2 if sheet != "Quantidade por secretaria" else 2
        header_row = 1
        for r in range(header_row + 1, ws_f.max_row + 1):
            vals = [ws_f.cell(r, c).value for c in range(1, ws_f.max_column + 1)]
            if all(v is None for v in vals):
                continue
            fields = {}
            for c in range(1, ws_f.max_column + 1):
                h = headers[c - 1]
                key = str(h) if h else f"col_{c}"
                fields[key] = cell_pair(ws_f, ws_v, r, c)
            rec = {
                "id": f"reg:iso:{slug(sheet)}:{r}",
                "file": FILES["iso"],
                "sheet": sheet,
                "row": r,
                "instrument": "iso",
                "raw": {k: v["value"] for k, v in fields.items()},
                "formulas": {k: v["formula"] for k, v in fields.items() if v["formula"]},
            }
            if sheet in {"37120", "37122", "37123", "37125", "Todas as normas"}:
                code_cell = ws_f.cell(r, 2).value
                cached = ws_v.cell(r, 2).value
                code, rule = iso_code(code_cell if not isinstance(code_cell, datetime) else code_cell)
                if isinstance(cached, datetime) and not isinstance(code_cell, datetime):
                    code, rule = iso_code(cached)
                elif isinstance(code_cell, datetime):
                    code, rule = iso_code(code_cell)
                rec["isoCode"] = code
                rec["isoCodeRule"] = rule
                rec["isoCodeRaw"] = jsonable(code_cell)
            records.append(rec)
            n += 1
        sheets_meta.append({"file": FILES["iso"], "sheet": sheet, "rows": n})

    # SEQV
    wf, wv = load_wb(FILES["seqv"], False), load_wb(FILES["seqv"], True)
    ws_f, ws_v = wf.active, wv.active
    n = 0
    for r in range(1, 34):
        fields = {}
        for c in range(1, 8):
            fields[f"col_{c}"] = cell_pair(ws_f, ws_v, r, c)
        if all(v["value"] is None and v["formula"] is None for v in fields.values()):
            continue
        records.append(
            {
                "id": f"reg:seqv:plan1:{r}",
                "file": FILES["seqv"],
                "sheet": "Plan1",
                "row": r,
                "instrument": "pe-seqv",
                "raw": {k: v["value"] for k, v in fields.items()},
                "formulas": {k: v["formula"] for k, v in fields.items() if v["formula"]},
            }
        )
        n += 1
    sheets_meta.append({"file": FILES["seqv"], "sheet": "Plan1", "rows": n, "merged": [str(x) for x in ws_f.merged_cells.ranges]})

    # PPA
    wf, wv = load_wb(FILES["ppa"], False), load_wb(FILES["ppa"], True)
    for sheet in wf.sheetnames:
        ws_f, ws_v = wf[sheet], wv[sheet]
        n = 0
        if sheet == "Indicadores":
            headers = [ws_f.cell(1, c).value for c in range(1, ws_f.max_column + 1)]
            for r in range(2, ws_f.max_row + 1):
                if all(ws_f.cell(r, c).value is None for c in range(1, 8)):
                    continue
                fields = {str(headers[c - 1]): cell_pair(ws_f, ws_v, r, c) for c in range(1, ws_f.max_column + 1)}
                records.append(
                    {
                        "id": f"reg:ppa:indicadores:{r}",
                        "file": FILES["ppa"],
                        "sheet": sheet,
                        "row": r,
                        "instrument": "ppa",
                        "raw": {k: v["value"] for k, v in fields.items()},
                        "formulas": {},
                    }
                )
                n += 1
        elif sheet == "Indicadores_PPA_2026_2029":
            headers = [ws_f.cell(2, c).value for c in range(1, 14)]
            for r in range(3, ws_f.max_row + 1):
                if all(ws_f.cell(r, c).value is None and ws_v.cell(r, c).value is None for c in range(2, 14)):
                    continue
                fields = {}
                for c in range(1, 14):
                    h = headers[c - 1] or f"col_{c}"
                    fields[str(h)] = cell_pair(ws_f, ws_v, r, c)
                records.append(
                    {
                        "id": f"reg:ppa:leitura:{r}",
                        "file": FILES["ppa"],
                        "sheet": sheet,
                        "row": r,
                        "instrument": "ppa",
                        "raw": {k: v["value"] for k, v in fields.items()},
                        "formulas": {k: v["formula"] for k, v in fields.items() if v["formula"]},
                        "note": "Aba de leitura: descrições podem estar deslocadas. Unidade e valores vêm de fórmula.",
                    }
                )
                n += 1
        else:
            for r in range(1, ws_f.max_row + 1):
                if all(ws_f.cell(r, c).value is None for c in range(1, 4)):
                    continue
                fields = {f"col_{c}": cell_pair(ws_f, ws_v, r, c) for c in range(1, 4)}
                records.append(
                    {
                        "id": f"reg:ppa:lista:{r}",
                        "file": FILES["ppa"],
                        "sheet": sheet,
                        "row": r,
                        "instrument": "ppa",
                        "raw": {k: v["value"] for k, v in fields.items()},
                        "formulas": {},
                    }
                )
                n += 1
        sheets_meta.append({"file": FILES["ppa"], "sheet": sheet, "rows": n})

    dump(RAW / "source-records.json", {"generatedAt": GENERATED_AT, "count": len(records), "records": records})
    dump(RAW / "manifest.json", {"generatedAt": GENERATED_AT, "sheets": sheets_meta, "recordCount": len(records)}, pretty=True)
    return records, sheets_meta


def rec_index(records):
    return {r["id"]: r for r in records}


def rel(n, frm, to, typ, origin, justification, evidence, confidence=None, similarity=None, status="pendente"):
    return {
        "id": f"rel:{n:04d}",
        "from": frm,
        "to": to,
        "type": typ,
        "origin": origin,
        "status": status if origin == "inferida" else "documentada",
        "confidence": confidence,
        "similarity": similarity,
        "evidence": evidence,
        "justification": justification,
        "history": [],
    }


def infer_theme_from_text(text: str) -> str | None:
    t = normalize_title(text)
    rules = [
        (("desemprego", "emprego", "renda", "empresa", "inflacao", "pib", "patente"), "tema:economia"),
        (("escola", "estudante", "ensino", "educacao", "diploma", "aluno"), "tema:educacao"),
        (("energia", "eletric", "gas", "iluminacao"), "tema:energia"),
        (("saude", "hospital", "medico", "mortalidade", "suicidio", "leito", "imuniz", "doenca"), "tema:saude"),
        (("residuo", "recicl", "aterro", "lixo"), "tema:meio-ambiente"),
        (("ar ", "pm2", "pm10", "efeito de estufa", "ozonio", "ruido", "arvore", "protecao natural", "clima", "calor"), "tema:meio-ambiente"),
        (("agua", "esgoto", "saneamento", "hidrometro"), "tema:saneamento"),
        (("transporte", "ciclovia", "onibus", "mobilidade", "estacionamento"), "tema:mobilidade"),
        (("habitacao", "domicilio", "desabrig", "assentamento"), "tema:habitacao"),
        (("pobreza", "gini", "assistencia", "vulneravel"), "tema:condicoes-sociais"),
        (("homicid", "policia", "crime", "bombeiro", "incendio"), "tema:seguranca"),
        (("orcamento", "divida", "receita", "imposto", "financ"), "tema:financas"),
        (("eleit", "corrup", "governanca", "dados abertos", "transpar"), "tema:governanca"),
        (("esporte", "recreacao", "cultur", "biblioteca"), "tema:esporte-cultura"),
        (("internet", "banda larga", "telecomun", "computador"), "tema:tecnologia"),
        (("desastre", "inund", "enchente", "resilien", "evacu"), "tema:cidade"),
        (("agricol", "alimento", "desnutr", "obes"), "tema:alimentacao"),
        (("planejamento urbano", "densidade", "uso do solo"), "tema:planejamento-urbano"),
    ]
    for keys, theme in rules:
        if any(k in t for k in keys):
            return theme
    return "tema:gestao"


def classify_ppa(code: str, name: str, program: str) -> dict:
    t = normalize_title(name)
    concept = "conceito:ppa-" + code
    theme = PPA_PROGRAM_THEME.get(str(program).zfill(4) if str(program).isdigit() and int(program) < 100 else str(program), "tema:gestao")
    if str(program) in PPA_PROGRAM_THEME:
        theme = PPA_PROGRAM_THEME[str(program)]
    mapping = [
        (("samu",), "conceito:tempo-resposta-samu", "tema:saude"),
        (("ideb",), "conceito:ideb", "tema:educacao"),
        (("led", "iluminacao"), "conceito:iluminacao-publica", "tema:cidade"),
        (("arboriza", "arborizacao"), "conceito:arborizacao", "tema:meio-ambiente"),
        (("atleta cidadao",), "conceito:atleta-cidadao", "tema:esporte-cultura"),
        (("desemprego",), "conceito:desemprego-da-cidade", "tema:economia"),
        (("pat", "caged", "emprego", "vagas"), "conceito:emprego-e-vagas", "tema:economia"),
        (("atencao primaria", "aps"), "conceito:cobertura-aps", "tema:saude"),
        (("mortalidade perinatal",), "conceito:mortalidade-perinatal", "tema:saude"),
        (("arbovirose", "dengue"), "conceito:arboviroses", "tema:saude"),
        (("plano diretor",), "conceito:plano-diretor", "tema:planejamento-urbano"),
        (("planejamento estrategico",), "conceito:planejamento-estrategico", "tema:planejamento"),
        (("transporte publico", "viagens"), "conceito:transporte-publico", "tema:mobilidade"),
        (("habitacion", "lotes regularizados", "familias atendidas"), "conceito:habitacao", "tema:habitacao"),
        (("cultura", "unesco", "artesao", "turismo"), "conceito:cultura", "tema:esporte-cultura"),
        (("residuo", "pevs", "compostagem"), "conceito:residuos", "tema:meio-ambiente"),
        (("esgoto", "agua", "nascente", "galeria", "drenagem", "reservatorio"), "conceito:saneamento-drenagem", "tema:saneamento"),
        (("orcament", "receita", "despesa", "folha"), "conceito:execucao-orcamentaria", "tema:financas"),
        (("capacitacao", "servidor", "aprendiz"), "conceito:gestao-de-pessoas", "tema:governanca"),
        (("esporte", "modalidade", "natacao", "ferias", "melhor idade"), "conceito:esporte-lazer", "tema:esporte-cultura"),
        (("idoso", "creas", "cras", "rua", "cadunico", "paif", "bolsa familia", "bpc"), "conceito:assistencia-social", "tema:condicoes-sociais"),
        (("policiamento", "resolutividade fiscal"), "conceito:protecao-cidadao", "tema:seguranca"),
        (("alvara", "viabilidade", "zoneamento", "projeto"), "conceito:licenciamento", "tema:planejamento-urbano"),
        (("agricol", "bovino", "calcário", "calcario", "selo de inspecao"), "conceito:agropecuaria", "tema:alimentacao"),
        (("parque", "cerrado", "espacos verdes"), "conceito:parques-areas-verdes", "tema:meio-ambiente"),
        (("sinalizacao", "mobilidade"), "conceito:mobilidade-urbana", "tema:mobilidade"),
        (("previd", "aposentad", "atuarial", "comprev"), "conceito:previdencia", "tema:previdencia"),
        (("tv camara", "legislativ"), "conceito:processo-legislativo", "tema:governanca"),
        (("cirurgia", "especialidade", "oncolog"), "conceito:atencao-especializada", "tema:saude"),
    ]
    for keys, conc, th in mapping:
        if any(k in t for k in keys):
            concept, theme = conc, th
            break
    kind = "indicador"
    if any(x in t for x in ["implantar", "implantacao", "elaborar", "elaboracao", "revisao", "manutencao", "modernizacao", "estruturacao", "requalificacao", "construcao"]):
        kind = "entrega_de_projeto"
    return {"theme": theme, "concept": concept, "kind": kind, "origin": "inferida"}


def classify_iegm(grupo, tipo, numero, texto) -> dict:
    t = (texto or "").lower()
    theme = IEGM_GROUP_THEME.get(grupo, "tema:gestao")
    entity = "pergunta"
    if "comentários" in t or "comentarios" in t or "impressões" in t:
        entity = "comentario"
    elif tipo == "DADOS EXTERNOS":
        entity = "indicador" if any(x in t for x in ["percentual", "informe", "taxa", "índice", "indice", "nº", "quantidade", "ideb", "fundeb"]) else "pergunta"
    elif any(x in t for x in ["tempo de resposta", "taxa de ", "percentual de", "índice de", "indice de", "ideb"]):
        entity = "indicador"
    elif t.startswith("o município") or t.startswith("a prefeitura") or t.startswith("há ") or "possui" in t[:40]:
        entity = "requisito"
    concept = f"conceito:iegm-{slug(grupo)}-{slug(str(numero))}"
    pairs = [
        (("samu",), "conceito:tempo-resposta-samu"),
        (("ideb",), "conceito:ideb"),
        (("led",), "conceito:iluminacao-publica"),
        (("cip", "iluminação pública", "iluminacao publica"), "conceito:cip-iluminacao"),
        (("plano diretor",), "conceito:plano-diretor"),
        (("ppa",), "conceito:ppa-como-instrumento"),
        (("atenção básica", "atencao basica", "saúde da família", "esf"), "conceito:cobertura-aps"),
        (("vacina",), "conceito:cobertura-vacinal"),
        (("arbovirose",), "conceito:arboviroses"),
        (("resíduos", "residuos", "coleta seletiva", "aterro"), "conceito:residuos"),
        (("esgoto", "água", "agua potável"), "conceito:saneamento-drenagem"),
        (("transporte", "ciclovia", "mobilidade"), "conceito:mobilidade-urbana"),
        (("lgpd", "dados pessoais"), "conceito:protecao-de-dados"),
        (("transpar", "lai", "e-sic"), "conceito:transparencia"),
        (("fundeb",), "conceito:fundeb"),
        (("creche", "pré-escola", "pre-escola"), "conceito:educacao-infantil"),
        (("compdec", "defesa civil", "desastre", "plancon"), "conceito:defesa-civil"),
        (("poda", "árvore", "arvore"), "conceito:arborizacao"),
    ]
    for keys, conc in pairs:
        if any(k in t for k in keys):
            concept = conc
            break
    return {"theme": theme, "concept": concept, "entityType": entity, "origin": "inferida"}


def iso_concept(title: str, segment: str | None) -> str:
    t = normalize_title(title)
    pairs = [
        (("taxa de desemprego da cidade",), "conceito:desemprego-da-cidade"),
        (("desemprego dos jovens", "desemprego de jovens"), "conceito:desemprego-jovens"),
        (("tempo de resposta para servicos de resposta de emergencia", "tempo de resposta para serviços"), "conceito:tempo-resposta-emergencia"),
        (("iluminacao publica", "iluminação pública"), "conceito:iluminacao-publica"),
        (("copas de arvores", "dossel de arvores", "cobertura por copas", "cobertura pelo dossel"), "conceito:arborizacao"),
        (("residuos", "recicl"), "conceito:residuos"),
        (("esgoto", "aguas residuais", "saneamento"), "conceito:saneamento-drenagem"),
        (("agua potavel", "agua domestica", "consumo total de agua"), "conceito:agua"),
        (("homicid",), "conceito:homicidios"),
        (("leitos hospitalares",), "conceito:leitos-hospitalares"),
        (("medicos por",), "conceito:medicos"),
        (("transporte publico",), "conceito:transporte-publico"),
        (("ciclovia",), "conceito:ciclovias"),
        (("pm2 5", "pm10", "qualidade do ar"), "conceito:qualidade-do-ar"),
        (("gases com efeito",), "conceito:gee"),
        (("energia de uso final",), "conceito:energia-per-capita"),
        (("areas designadas para protecao natural", "protecao natural"), "conceito:areas-protegidas"),
        (("habitacao",), "conceito:habitacao"),
        (("pobreza",), "conceito:pobreza"),
        (("participacao eleitoral", "mulheres", "eleit"), "conceito:governanca-eleitoral"),
        (("dados abertos",), "conceito:dados-abertos"),
        (("inund", "enchente", "desastre"), "conceito:resiliencia-desastres"),
    ]
    for keys, conc in pairs:
        if any(k in t for k in keys):
            return conc
    if segment:
        return "conceito:iso-" + slug(segment)
    return "conceito:iso-" + slug(t[:48])


def build(records):
    by_id = rec_index(records)
    entities = []
    results = []
    relations = []
    diagnostics = []
    organizations = {}
    themes = {}
    concepts = {}
    rel_n = 0

    def add_org(name):
        k = org_key(name)
        if not k:
            return None
        if k in ORG_ALIASES:
            oid, sigla, nome, natureza = ORG_ALIASES[k]
        else:
            oid = "org:" + slug(k)
            sigla, nome, natureza = str(name).strip(), str(name).strip(), "nao_classificado"
        if oid not in organizations:
            organizations[oid] = {
                "id": oid,
                "type": "Organizacao",
                "sigla": sigla,
                "name": nome,
                "natureza": natureza,
                "aliases": [],
            }
        alias = str(name).strip()
        if alias and alias not in organizations[oid]["aliases"]:
            organizations[oid]["aliases"].append(alias)
        return oid

    def add_theme(tid, name=None):
        if tid not in themes:
            themes[tid] = {"id": tid, "type": "Tema", "name": name or tid.split(":")[-1].replace("-", " ")}
        return tid

    def add_concept(cid, name, definition, origin="inferida"):
        if cid not in concepts:
            concepts[cid] = {
                "id": cid,
                "type": "Conceito",
                "name": name,
                "definition": definition,
                "origin": origin,
            }
        return cid

    # seed themes from ISO segments and IEGM groups
    for seg, (tid, sid) in ISO_SEGMENT_THEME.items():
        add_theme(tid, tid.split(":")[-1].replace("-", " "))
        add_theme(sid, seg)
    for g, tid in IEGM_GROUP_THEME.items():
        add_theme(tid)
    for tid in set(PPA_PROGRAM_THEME.values()):
        add_theme(tid)
    add_theme("tema:previdencia", "previdencia")
    add_theme("tema:saneamento", "saneamento")
    add_theme("tema:gestao", "gestao")

    instruments = [
        {"id": "inst:iegm", "type": "Instrumento", "kind": "Indice", "name": "IEGM", "orgao": "TCE-SP"},
        {"id": "inst:ppa", "type": "Instrumento", "kind": "Plano", "name": "PPA 2026-2029", "orgao": "Município de São José dos Campos"},
        {"id": "inst:iso37120", "type": "Instrumento", "kind": "Norma", "name": "ISO 37120", "orgao": "ISO"},
        {"id": "inst:iso37122", "type": "Instrumento", "kind": "Norma", "name": "ISO 37122", "orgao": "ISO"},
        {"id": "inst:iso37123", "type": "Instrumento", "kind": "Norma", "name": "ISO 37123", "orgao": "ISO"},
        {"id": "inst:iso37125", "type": "Instrumento", "kind": "Norma", "name": "ISO 37125", "orgao": "ISO"},
        {"id": "inst:pe-seqv", "type": "Instrumento", "kind": "Plano", "name": "Planejamento estratégico SEQV — Ciclo 3", "orgao": "SEQV"},
    ]
    versions = [
        {"id": "ver:iegm:2024-2025", "instrument": "inst:iegm", "label": "Arquivo 2024/2025", "file": FILES["iegm"]},
        {"id": "ver:ppa:2026-2029", "instrument": "inst:ppa", "label": "PPA 2026-2029 PLAN-PPA-INICIAL", "file": FILES["ppa"], "lei": "11193/2025", "xmlDate": "2026-02-02"},
        {"id": "ver:iso:pit-2026", "instrument": "inst:iso37120", "label": "PIT 2026", "file": FILES["iso"]},
        {"id": "ver:pe-seqv:ciclo-3", "instrument": "inst:pe-seqv", "label": "Ciclo 3 — 10/09/2025", "file": FILES["seqv"]},
    ]

    # ---- ISO entities
    iso_by_norm_code = {}
    todas = {}
    for rec in records:
        if rec["sheet"] == "Todas as normas" and rec.get("isoCode"):
            norma = str(rec["raw"].get("Norma") or "").replace(".0", "")
            todas[(norma, rec["isoCode"])] = rec

    for rec in records:
        if rec["sheet"] not in {"37120", "37122", "37123", "37125"}:
            continue
        raw = rec["raw"]
        if str(raw.get("Norma") or "").startswith("Total") or raw.get("Norma") == "Total":
            continue
        if not rec.get("isoCode"):
            continue
        norma = rec["sheet"]
        code = rec["isoCode"]
        title = raw.get("Descrição") or raw.get("Descricao") or ""
        org_name = raw.get("Secretarias") or raw.get("Secretaria")
        oid = add_org(org_name) if org_name else None
        meta = todas.get((norma, code))
        metodologia = None
        segmento = None
        todas_org = None
        if meta:
            metodologia = meta["raw"].get("Descrição")
            segmento = meta["raw"].get("Segmento")
            # 4th column header is misleading
            for k, v in meta["raw"].items():
                if k not in {"Norma", "Indicador", "Segmento", "Descrição"} and v:
                    todas_org = v
        eid = f"ind:iso{norma}:{code}"
        theme, subtheme = (None, None)
        if segmento and segmento in ISO_SEGMENT_THEME:
            theme, subtheme = ISO_SEGMENT_THEME[segmento]
        concept = iso_concept(str(title), segmento)
        add_concept(concept, concept.split(":")[-1].replace("-", " "), f"Conceito atribuído a partir do título do indicador ISO: {title}", "inferida")
        if not theme:
            theme = infer_theme_from_text(str(title) + " " + str(org_name or ""))
            if theme:
                add_theme(theme)
        blocked = eid in ANOMALOUS
        ent = {
            "id": eid,
            "type": "Indicador",
            "instrument": f"inst:iso{norma}",
            "code": code,
            "name": title,
            "nameNormalized": normalize_title(title),
            "isoMark": mark_iso(str(title)),
            "segment": segmento,
            "theme": theme,
            "subtheme": subtheme,
            "concept": concept,
            "organization": oid or add_org(todas_org),
            "methodology": metodologia if norma != "37125" else None,
            "methodologyNote": (
                "ISO 37125 não traz metodologia na aba Todas as normas; a descrição é o título."
                if norma == "37125"
                else "Metodologia lida da aba Todas as normas."
            ),
            "status2024": raw.get("Status de 2024"),
            "evolution": (str(raw.get("Status")).strip() if raw.get("Status") is not None else None),
            "sourceRecords": [rec["id"]] + ([meta["id"]] if meta else []),
            "blockedForAnalysis": blocked,
            "blockReason": ANOMALOUS.get(eid),
            "classificationOrigin": "documentada" if segmento else "inferida",
            "notes": [],
        }
        if rec.get("isoCodeRule", "").startswith("data"):
            ent["notes"].append(f"Código reconstruído a partir de data Excel ({rec.get('isoCodeRaw')}); regra {rec['isoCodeRule']}.")
        if code == "06.36.04" or rec.get("isoCodeRaw") == "6.36.04":
            ent["notes"].append("Código original sem zero à esquerda: 6.36.04.")
            ent["codeOriginal"] = "6.36.04"
        if not oid:
            ent["notes"].append("Secretaria/organização ausente na planilha.")
        iso_by_norm_code[(norma, code)] = ent
        entities.append(ent)
        if norma != "37125":
            for year, key in [("2023", "Resultado 2023"), ("2024", "Resultado 2024"), ("2025", "Resultado 2025")]:
                val = raw.get(key)
                results.append(
                    {
                        "id": f"res:{eid}:{year}",
                        "indicator": eid,
                        "period": year,
                        "value": val,
                        "blockedForAnalysis": blocked,
                        "sourceRecord": rec["id"],
                    }
                )
        if rec["raw"].get("col_10"):
            diagnostics.append(
                {
                    "id": f"diag:iso-nota:{norma}:{code}",
                    "severity": "info",
                    "title": f"Nota na coluna sem cabeçalho — ISO {norma} {code}",
                    "detail": str(rec["raw"].get("col_10")),
                    "evidence": [rec["id"]],
                    "origin": "documentada",
                }
            )

    # 23.01 contradiction
    e2301 = iso_by_norm_code.get(("37120", "23.01"))
    if e2301:
        e2301["nameFromResultSheet"] = e2301["name"]
        e2301["adoptedName"] = e2301["methodology"]
        e2301["adoptedNameSource"] = "Todas as normas (decisão confirmada: usar metodologia desta aba)"
        e2301["notes"].append(
            "Decisão: metodologia da aba Todas as normas. Título da aba 37120 contradiz essa metodologia. "
            "A metodologia de Todas as normas para 23.01 é idêntica à de 22.04. "
            "Os resultados 100 / 100 / 97,22 coincidem com 23.02, não com 22.01 nem 22.04. Segmento na aba Todas as normas: Água."
        )
        diagnostics.append(
            {
                "id": "diag:iso37120:23.01",
                "severity": "alta",
                "title": "ISO 37120 código 23.01 — contradição de descrição",
                "detail": e2301["notes"][-1],
                "evidence": e2301["sourceRecords"],
                "origin": "documentada",
                "ambiguity": True,
            }
        )

    # ---- PPA
    lista = {}
    lista_row = {}
    for rec in records:
        if rec["sheet"] == "Descricao_Unidade_Medida":
            code = rec["raw"].get("col_1")
            desc = rec["raw"].get("col_2")
            und = rec["raw"].get("col_3")
            if code and str(code).isdigit() and desc:
                lista[str(int(code)) if str(code).isdigit() else str(code)] = {"descricao": str(desc).strip(), "unidade": und, "record": rec["id"]}
                lista_row[str(int(code))] = rec["row"]

    leitura_by_code_prog = {}
    ppa_programs = {}
    deslocados = 0
    for rec in records:
        if rec["sheet"] != "Indicadores_PPA_2026_2029":
            continue
        raw = rec["raw"]
        inst = str(raw.get("Descricao") or "")
        code = raw.get("Indicador")
        if inst.startswith("Institui") or inst.startswith("Insitui"):
            diagnostics.append(
                {
                    "id": f"diag:ppa-instituicao:{rec['row']}",
                    "severity": "info",
                    "title": "Linha de instituição na aba de leitura",
                    "detail": inst,
                    "evidence": [rec["id"]],
                    "origin": "documentada",
                }
            )
            add_org(inst.split(":", 1)[-1] if ":" in inst else inst)
            continue
        prog = raw.get("Programa")
        prog_s = str(prog).zfill(4) if isinstance(prog, int) or (isinstance(prog, str) and prog.isdigit() and len(str(prog)) <= 4) else str(prog or "")
        if prog_s == "0016" or str(prog) == "16":
            prog_s = "0016"
        nome_prog = raw.get("Descricao")
        if prog_s and nome_prog:
            pid = f"prog:ppa:{prog_s}"
            ppa_programs[pid] = {
                "id": pid,
                "type": "Programa",
                "code": prog_s,
                "name": str(nome_prog).strip(),
                "secretariaCodigo": raw.get("Código Secretaria"),
                "sourceRecords": ppa_programs.get(pid, {}).get("sourceRecords", []) + [rec["id"]],
            }
        if code is None:
            continue
        code_s = str(int(code)) if str(code).replace(".0", "").isdigit() else str(code)
        oficial = lista.get(code_s)
        leitura_desc = raw.get("Descricao_Indicador")
        shifted = False
        if oficial and leitura_desc and normalize_title(oficial["descricao"]) != normalize_title(str(leitura_desc)):
            shifted = True
            deslocados += 1
        leitura_by_code_prog[(code_s, prog_s)] = {
            "record": rec["id"],
            "row": rec["row"],
            "leituraDesc": leitura_desc,
            "shifted": shifted,
            "indiceRecente": raw.get("Índice Recente"),
            "indiceFuturo": raw.get("Índice Futuro"),
            "metas": [raw.get("Meta Ano 1"), raw.get("Meta Ano 2"), raw.get("Meta Ano 3"), raw.get("Meta Ano 4")],
            "unidadeLeitura": raw.get("Unidade de Medida"),
            "secretariaCodigo": str(raw.get("Código Secretaria") or "").zfill(2) if raw.get("Código Secretaria") is not None else None,
            "programaNome": nome_prog,
        }

    # PPA indicators from Indicadores sheet (authoritative values)
    ppa_ind_entities = {}
    acoes = []
    receitas = []
    for rec in records:
        if rec["sheet"] != "Indicadores":
            continue
        raw = rec["raw"]
        prog = raw.get("ns1:CodigoPrograma")
        prog_s = str(int(prog)).zfill(4) if isinstance(prog, (int, float)) or (isinstance(prog, str) and str(prog).isdigit()) else (str(prog) if prog else "")
        if raw.get("ns1:CodigoIndicador") is not None:
            code = str(int(raw["ns1:CodigoIndicador"])) if str(raw["ns1:CodigoIndicador"]).replace(".0", "").isdigit() else str(raw["ns1:CodigoIndicador"])
            oficial = lista.get(code, {})
            name = oficial.get("descricao") or f"Indicador PPA {code} (descrição ausente na lista oficial)"
            key = (code, prog_s)
            leitura = leitura_by_code_prog.get(key) or {}
            # try unpadded program
            if not leitura:
                for (c, p), val in leitura_by_code_prog.items():
                    if c == code and p.lstrip("0") == prog_s.lstrip("0"):
                        leitura = val
                        break
            sec_code = leitura.get("secretariaCodigo")
            org = None
            if sec_code and sec_code in PPA_SECRETARIA_CODE:
                org = add_org(PPA_SECRETARIA_CODE[sec_code])
            cls = classify_ppa(code, name, prog_s)
            add_concept(cls["concept"], name, f"Conceito ligado ao indicador PPA {code}: {name}")
            add_theme(cls["theme"])
            eid = f"ind:ppa:{code}:{prog_s}"
            ent = {
                "id": eid,
                "type": "Indicador",
                "instrument": "inst:ppa",
                "code": code,
                "program": prog_s,
                "name": name,
                "nameSource": "Descricao_Unidade_Medida",
                "unit": oficial.get("unidade"),
                "kind": cls["kind"],
                "theme": cls["theme"],
                "concept": cls["concept"],
                "organization": org,
                "leituraDescricao": leitura.get("leituraDesc"),
                "leituraDeslocada": bool(leitura.get("shifted")),
                "sourceRecords": [rec["id"]] + ([oficial["record"]] if oficial else []) + ([leitura["record"]] if leitura.get("record") else []),
                "classificationOrigin": "inferida",
                "notes": [],
            }
            if leitura.get("shifted"):
                ent["notes"].append("A descrição da aba de leitura não coincide com a lista oficial; a descrição adotada é a da lista.")
            if not oficial:
                ent["notes"].append("Código não encontrado na aba Descricao_Unidade_Medida.")
            entities.append(ent)
            ppa_ind_entities[eid] = ent
            results.append(
                {
                    "id": f"res:{eid}",
                    "indicator": eid,
                    "period": "PPA-2026-2029",
                    "indiceRecente": raw.get("ns1:IndiceRecente"),
                    "indiceFuturo": raw.get("ns1:IndiceFuturo"),
                    "metas": [raw.get("ns1:QuantidadeAno1"), raw.get("ns1:QuantidadeAno2"), raw.get("ns1:QuantidadeAno3"), raw.get("ns1:QuantidadeAno4")],
                    "sourceRecord": rec["id"],
                    "blockedForAnalysis": False,
                }
            )
        elif raw.get("ns1:CodigoAcao") is not None:
            code = str(raw["ns1:CodigoAcao"])
            eid = f"acao:ppa:{code}:{prog_s}"
            nome_chave = f"Ação {code} do programa {prog_s}"
            ent = {
                "id": eid,
                "type": "Acao",
                "instrument": "inst:ppa",
                "code": code,
                "program": prog_s,
                "name": nome_chave,
                "nameOrigin": "nome-chave criado porque a planilha não traz o nome da ação",
                "sourceRecords": [rec["id"]],
                "metasFisicas": [raw.get("ns1:QuantidadeMetaFisica"), raw.get("ns1:QuantidadeMetaFisica5"), raw.get("ns1:QuantidadeMetaFisica7"), raw.get("ns1:QuantidadeMetaFisica9")],
                "custos": [raw.get("ns1:ValorCustoFinanceiro"), raw.get("ns1:ValorCustoFinanceiro6"), raw.get("ns1:ValorCustoFinanceiro8"), raw.get("ns1:ValorCustoFinanceiro10")],
            }
            entities.append(ent)
            acoes.append(ent)
        elif raw.get("ns1:Codigo") is not None:
            eid = f"rec:ppa:{raw.get('ns1:Codigo')}:{rec['row']}"
            entities.append(
                {
                    "id": eid,
                    "type": "Receita",
                    "instrument": "inst:ppa",
                    "code": raw.get("ns1:Codigo"),
                    "tipo": raw.get("Tipo11"),
                    "deducao": raw.get("ns1:ReceitaDeducao"),
                    "valores": [raw.get("ns1:ValorAno1"), raw.get("ns1:ValorAno2"), raw.get("ns1:ValorAno3"), raw.get("ns1:ValorAno4")],
                    "sourceRecords": [rec["id"]],
                }
            )
            receitas.append(eid)

    for p in ppa_programs.values():
        entities.append(p)

    if "42" in lista:
        diagnostics.append(
            {
                "id": "diag:ppa:codigo-42",
                "severity": "media",
                "title": "Código 42 presente na lista e ausente nas 144 linhas de indicador",
                "detail": f"A lista oficial traz o código 42: {lista['42']['descricao']}. Não há linha de indicador com esse código na aba Indicadores.",
                "evidence": [lista["42"]["record"]],
                "origin": "documentada",
            }
        )

    # ---- IEGM
    iegm_ents = {}
    iegm_by_group_num = {}
    for rec in records:
        if rec["instrument"] != "iegm":
            continue
        raw = rec["raw"]
        grupo = raw.get("Grupo")
        numero = str(raw.get("Número da Pergunta") or "").strip()
        texto = raw.get("Texto da Pergunta")
        tipo = raw.get("Tipo de Dado")
        sec = raw.get("SECRETARIA RESPONSÁVEL")
        cls = classify_iegm(grupo, tipo, numero, texto)
        add_theme(cls["theme"])
        add_concept(cls["concept"], str(texto)[:80] if texto else numero, f"Conceito do item IEGM {grupo} {numero}")
        oid = add_org(sec) if sec else None
        gslug = slug(grupo)
        eid = f"iegm:{gslug}:{slug(numero)}"
        if cls["entityType"] == "indicador":
            eid = f"ind:iegm:{gslug}:{numero}"
        elif cls["entityType"] == "requisito":
            eid = f"req:iegm:{gslug}:{numero}"
        else:
            eid = f"perg:iegm:{gslug}:{numero}"
        parent = None
        item = raw.get("ITEM RESPOSTA")
        if item and item not in {"-", None}:
            m = re.match(r"([0-9A-Za-z.]+)", str(item))
            if m:
                parent = m.group(1)
        ent = {
            "id": eid,
            "type": {"indicador": "Indicador", "requisito": "Requisito", "comentario": "Comentario", "pergunta": "Pergunta"}[cls["entityType"]],
            "instrument": "inst:iegm",
            "group": grupo,
            "code": numero,
            "name": texto,
            "dataType": tipo,
            "theme": cls["theme"],
            "concept": cls["concept"],
            "organization": oid,
            "answer": raw.get("Resposta"),
            "itemResposta": item,
            "parentQuestion": parent,
            "score": raw.get("Pontuação Obtida"),
            "scoreMax": raw.get("Pontuação Máxima"),
            "formula": raw.get("Fórmula geral"),
            "diretriz": raw.get("Diretriz"),
            "sourceRecords": [rec["id"]],
            "classificationOrigin": "inferida",
            "notes": [],
        }
        if rec["row"] == 5:
            ent["notes"].append("Resposta registrada como 'Erro nas respostas recebidas'.")
        if rec["row"] in (7, 10):
            ent["notes"].append("A planilha registra interrupção de envio de dados de UBS ao SIA/SUS a partir de julho/2023.")
        entities.append(ent)
        iegm_ents[eid] = ent
        iegm_by_group_num[(grupo, numero)] = ent

    # ---- SEQV
    perspectives = {}
    current_persp = None
    seqv_strats = []
    for rec in records:
        if rec["instrument"] != "pe-seqv" or rec["row"] < 4 or rec["row"] > 25:
            continue
        raw = rec["raw"]
        if raw.get("col_1"):
            current_persp = str(raw["col_1"]).strip()
            pid = "persp:seqv:" + slug(current_persp)
            perspectives[pid] = {
                "id": pid,
                "type": "Perspectiva",
                "name": current_persp,
                "sourceRecords": [rec["id"]],
            }
        elif rec["row"] in (17, 18):
            current_persp = "Sem rótulo de perspectiva"
            pid = "persp:seqv:sem-rotulo"
            perspectives[pid] = {
                "id": pid,
                "type": "Perspectiva",
                "name": current_persp,
                "note": "Linhas 17 e 18 não têm rótulo de perspectiva. A Perspectiva 3 não aparece na planilha.",
                "sourceRecords": perspectives.get(pid, {}).get("sourceRecords", []) + [rec["id"]],
            }
        pid = "persp:seqv:" + slug(current_persp or "sem-rotulo")
        resp_raw = raw.get("col_3") or ""
        # strip person names: keep unit only
        unit = re.sub(r"\([^)]*\)", "", str(resp_raw))
        unit = re.sub(r"\s+", " ", unit).strip(" /+")
        add_org("SEQV")
        n = rec["row"] - 3
        sid = f"est:seqv:{rec['row']}"
        iid = f"ind:seqv:{rec['row']}"
        concept = "conceito:seqv-" + slug(raw.get("col_5") or rec["row"])
        add_concept(concept, str(raw.get("col_5") or ""), f"Indicador do BSC SEQV linha {rec['row']}")
        strat = {
            "id": sid,
            "type": "Estrategia",
            "instrument": "inst:pe-seqv",
            "name": raw.get("col_2"),
            "perspective": pid,
            "organization": "org:seqv",
            "responsibleUnit": unit or None,
            "responsibleRawPreserved": resp_raw,
            "peopleOmitted": True,
            "actionPlan": raw.get("col_4"),
            "indicatorId": iid,
            "controlType": raw.get("col_7"),
            "theme": "tema:esporte-cultura" if rec["row"] <= 16 or rec["row"] >= 19 else "tema:governanca",
            "sourceRecords": [rec["id"]],
            "notes": [],
        }
        if rec["row"] == 8:
            strat["notes"].append("Texto original: 'Crias parcerias'.")
        if rec["row"] == 10:
            strat["notes"].append("Meta: 'A definir, de acordo com o mapeamento'.")
        if rec["row"] == 14:
            strat["notes"].append("Meta truncada na planilha: 'a cada no'.")
        ind = {
            "id": iid,
            "type": "Indicador",
            "instrument": "inst:pe-seqv",
            "name": raw.get("col_5"),
            "meta": raw.get("col_6"),
            "controlType": raw.get("col_7"),
            "theme": strat["theme"],
            "concept": concept,
            "organization": "org:seqv",
            "strategy": sid,
            "sourceRecords": [rec["id"]],
            "classificationOrigin": "inferida",
            "notes": ["BSC da SEQV: responsável só pela unidade; pessoas nomeadas não entram como entidade."],
        }
        if raw.get("col_5") and "edições" in str(raw.get("col_5")).lower():
            ind["concept"] = "conceito:atleta-cidadao"
            strat["theme"] = ind["theme"] = "tema:esporte-cultura"
        entities.append(strat)
        entities.append(ind)
        seqv_strats.append(strat)
    for p in perspectives.values():
        entities.append(p)
        add_theme("tema:esporte-cultura", "esporte e cultura")
        add_theme("tema:governanca")

    diagnostics.append(
        {
            "id": "diag:seqv:perspectiva-3",
            "severity": "media",
            "title": "BSC SEQV sem Perspectiva 3 e sem missão, visão e valores preenchidos",
            "detail": "Há Perspectiva 1, 2 e 4. As linhas 17–18 não têm rótulo. Missão, visão e valores estão só como rótulo.",
            "evidence": ["reg:seqv:plan1:2", "reg:seqv:plan1:17"],
            "origin": "documentada",
        }
    )

    # formal relations
    def add_rel(*args, **kwargs):
        nonlocal rel_n
        rel_n += 1
        relations.append(rel(rel_n, *args, **kwargs))

    for ent in entities:
        if ent.get("organization"):
            src = (ent.get("sourceRecords") or ["sem-registro"])[0]
            add_rel(
                ent["id"],
                ent["organization"],
                "responsabilidade",
                "documentada",
                "A planilha atribui esta organização como responsável.",
                [src],
                1.0,
                status="documentada",
            )
        if ent.get("theme") and ent["type"] in {"Indicador", "Pergunta", "Requisito", "Estrategia"}:
            add_rel(
                ent["id"],
                ent["theme"],
                "relacao_tematica",
                ent.get("classificationOrigin") or "inferida",
                "Tema atribuído a partir do grupo/segmento/programa da planilha ou da leitura do texto.",
                ent.get("sourceRecords") or [],
                0.7 if ent.get("classificationOrigin") == "inferida" else 0.95,
            )
        if ent.get("concept") and ent["type"] == "Indicador":
            add_rel(
                ent["id"],
                ent["concept"],
                "mensuracao",
                "inferida",
                "O indicador foi ligado ao conceito semântico após leitura do título. Não implica equivalência com outros indicadores do mesmo conceito.",
                ent.get("sourceRecords") or [],
                0.66,
            )
        if ent["type"] == "Indicador" and ent.get("program") and ent.get("instrument") == "inst:ppa":
            add_rel(
                f"prog:ppa:{ent['program']}",
                ent["id"],
                "vinculacao",
                "documentada",
                "A aba Indicadores do PPA vincula o código do indicador ao código do programa.",
                ent.get("sourceRecords") or [],
                1.0,
            )
        if ent["type"] == "Acao":
            add_rel(
                f"prog:ppa:{ent['program']}",
                ent["id"],
                "hierarquia",
                "documentada",
                "A ação aparece na mesma linha/programa da exportação do PPA.",
                ent.get("sourceRecords") or [],
                1.0,
            )
        if ent["type"] in {"Pergunta", "Requisito", "Indicador"} and ent.get("instrument") == "inst:iegm" and ent.get("parentQuestion"):
            parent = iegm_by_group_num.get((ent["group"], ent["parentQuestion"]))
            if parent:
                add_rel(
                    ent["id"],
                    parent["id"],
                    "dependencia_pergunta",
                    "documentada",
                    f"ITEM RESPOSTA indica dependência de {ent['parentQuestion']}: {ent.get('itemResposta')}.",
                    ent.get("sourceRecords") or [],
                    0.95,
                )

    # same PPA code in multiple programs
    by_ppa_code = defaultdict(list)
    for e in entities:
        if e.get("instrument") == "inst:ppa" and e["type"] == "Indicador":
            by_ppa_code[e["code"]].append(e)
    for code, group in by_ppa_code.items():
        if len(group) > 1:
            for i in range(len(group)):
                for j in range(i + 1, len(group)):
                    add_rel(
                        group[i]["id"],
                        group[j]["id"],
                        "mesmo_codigo_programas_distintos",
                        "documentada",
                        f"O código PPA {code} se repete em programas distintos; os resultados não são o mesmo registro.",
                        group[i]["sourceRecords"] + group[j]["sourceRecords"],
                        1.0,
                    )

    # ISO twins by normalized title
    iso_inds = [e for e in entities if e["type"] == "Indicador" and str(e.get("instrument", "")).startswith("inst:iso")]
    by_title = defaultdict(list)
    for e in iso_inds:
        by_title[e["nameNormalized"]].append(e)
    twin_pairs = []
    for title, group in by_title.items():
        if len(group) < 2 or not title:
            continue
        for i in range(len(group)):
            for j in range(i + 1, len(group)):
                a, b = group[i], group[j]
                twin_pairs.append((a, b, 1.0, "titulo_normalizado_igual"))
                has_method_a = bool(a.get("methodology"))
                has_method_b = bool(b.get("methodology"))
                if a.get("blockedForAnalysis") or b.get("blockedForAnalysis"):
                    rtype = "candidato_gemeo"
                    just = "Título normalizado igual, mas ao menos um lado está bloqueado para análise por anomalia ou contradição."
                    conf = 0.4
                elif not has_method_a or not has_method_b:
                    rtype = "evidencia_insuficiente"
                    just = "Título normalizado igual. Falta metodologia e/ou resultado em pelo menos um dos lados (em geral a ISO 37125). Equivalência não confirmada."
                    conf = 0.55
                else:
                    rtype = "candidato_gemeo"
                    just = "Título normalizado igual e ambos têm metodologia na aba Todas as normas. Ainda assim a equivalência exige comparação de fórmula, unidade, população e fonte; permanece candidato."
                    conf = 0.7
                add_rel(
                    a["id"],
                    b["id"],
                    rtype,
                    "documentada" if title else "inferida",
                    just,
                    a["sourceRecords"] + b["sourceRecords"],
                    conf,
                    1.0,
                )

    # partial title candidates: reciclados
    def find_iso(norm, code):
        return iso_by_norm_code.get((norm, code))

    # curated cross analyses (inferred unless noted)
    curated = []

    def cur(a, b, typ, origin, just, evidence, conf, sim=None):
        curated.append((a, b, typ, origin, just, evidence, conf, sim))

    samu_iegm = next((e for e in entities if e.get("instrument") == "inst:iegm" and e.get("code") == "31.1" and e.get("group") == "i-Saúde"), None)
    samu_ppa = [e for e in entities if e.get("code") == "87" and e.get("instrument") == "inst:ppa"]
    iso_emerg = find_iso("37120", "15.07")
    if samu_iegm:
        for p in samu_ppa:
            cur(
                samu_iegm["id"],
                p["id"],
                "equivalencia_parcial",
                "inferida",
                "Os dois tratam de tempo de resposta do SAMU em minutos. O IEGM pede mínimo, médio e máximo de 2022–2024 e compara o médio de 2024 com a média dos médios anteriores. O PPA cita classificação de risco, unidade MINUTOS, índice recente 37. A coincidência do valor 37 (médio IEGM 2024 e índice recente do PPA) é documentada e não prova a mesma metodologia. Fórmula do PPA ausente.",
                samu_iegm["sourceRecords"] + p["sourceRecords"],
                0.62,
                0.78,
            )
        if iso_emerg:
            cur(
                samu_iegm["id"],
                iso_emerg["id"],
                "relacao_tematica",
                "inferida",
                "A ISO 37120 15.07 mede tempo de resposta de serviços de emergência a partir da chamada inicial, sem citar SAMU. Responsável SEPAC, distinto da SS. Proximidade de tempo de resposta, escopos diferentes.",
                samu_iegm["sourceRecords"] + iso_emerg["sourceRecords"],
                0.48,
                0.55,
            )

    led = [e for e in entities if e.get("code") == "128" and e.get("instrument") == "inst:ppa"]
    iso_luz = find_iso("37120", "07.06")
    iso_luz25 = find_iso("37125", "06.04")
    iso_ref = find_iso("37122", "07.07")
    iegm_led = next((e for e in entities if e.get("instrument") == "inst:iegm" and e.get("code") == "3.1" and e.get("group") == "i-Amb"), None)
    for p in led:
        if iso_luz:
            cur(
                p["id"],
                iso_luz["id"],
                "contribuicao",
                "inferida",
                "O PPA 128 conta novos locais com LED. A ISO 37120 07.06 mede consumo de eletricidade da iluminação pública por km. São fenômenos ligados; a contribuição da modernização para o consumo é hipótese de gestão, não fato declarado.",
                p["sourceRecords"] + iso_luz["sourceRecords"],
                0.58,
                0.6,
            )
        if iso_ref:
            cur(
                p["id"],
                iso_ref["id"],
                "equivalencia_parcial",
                "inferida",
                "PPA 128 mede novos locais com LED. ISO 37122 07.07 mede porcentagem de iluminação pública reformada e instalada recentemente (URBAM, resultados 100). Medidas diferentes (contagem vs percentual) sobre modernização da iluminação.",
                p["sourceRecords"] + iso_ref["sourceRecords"],
                0.6,
                0.64,
            )
        if iegm_led:
            cur(
                p["id"],
                iegm_led["id"],
                "relacao_tematica",
                "inferida",
                "O IEGM i-Amb 3.1 cita substituição de fluorescentes por LED como ação interna de uso racional de recursos, não modernização da iluminação pública.",
                p["sourceRecords"] + iegm_led["sourceRecords"],
                0.42,
                0.45,
            )

    ideb_iegm = [e for e in entities if e.get("instrument") == "inst:iegm" and e.get("concept") == "conceito:ideb"]
    ideb_ppa = [e for e in entities if e.get("instrument") == "inst:ppa" and e.get("code") in {"63", "68"}]
    for a in ideb_iegm:
        for b in ideb_ppa:
            cur(
                a["id"],
                b["id"],
                "relacao_tematica",
                "documentada",
                "Ambos citam IDEB. O IEGM pede metas e resultados do IDEB do município. O PPA mede percentual de escolas da REM que atingiram ou ultrapassaram a meta do IDEB. Medidas diferentes.",
                a["sourceRecords"] + b["sourceRecords"],
                0.72,
                0.7,
            )

    desemp_ppa = [e for e in entities if e.get("instrument") == "inst:ppa" and e.get("code") in {"71", "72", "73"}]
    desemp_iso = find_iso("37120", "05.01")
    for p in desemp_ppa:
        if desemp_iso:
            cur(
                p["id"],
                desemp_iso["id"],
                "relacao_tematica",
                "inferida",
                "O PPA mede vagas PAT / CAGED / empresas. A ISO mede taxa de desemprego da cidade. Relação temática com emprego, não equivalência.",
                p["sourceRecords"] + desemp_iso["sourceRecords"],
                0.5,
                0.48,
            )

    arb_ppa = [e for e in entities if e.get("instrument") == "inst:ppa" and e.get("code") in {"98", "101"}]
    arb_iso = [find_iso("37125", "06.12"), find_iso("37123", "08.08"), find_iso("37120", "21.05.02")]
    for p in arb_ppa:
        for iso in arb_iso:
            if iso:
                cur(
                    p["id"],
                    iso["id"],
                    "contribuicao",
                    "inferida",
                    "Plantio/revisão de arborização no PPA e cobertura de copas ou número de árvores na ISO. Contribuição possível, não declarada; medidas diferentes (unidades plantadas vs cobertura/contagem).",
                    p["sourceRecords"] + iso["sourceRecords"],
                    0.52,
                    0.5,
                )

    seqv_atleta = next((e for e in entities if e["id"] == "ind:seqv:5"), None)
    ppa_atleta = [e for e in entities if e.get("instrument") == "inst:ppa" and e.get("code") == "144"]
    if seqv_atleta:
        for p in ppa_atleta:
            cur(
                seqv_atleta["id"],
                p["id"],
                "relacao_tematica",
                "inferida",
                "SEQV mede edições do Atleta Cidadão. PPA 144 mede taxa de permanência anual de atletas no programa. Mesmo programa citado, medidas diferentes.",
                seqv_atleta["sourceRecords"] + p["sourceRecords"],
                0.64,
                0.66,
            )
        for code in [("37120", "14.01"), ("37120", "14.02"), ("37120", "17.01")]:
            iso = find_iso(*code)
            if iso:
                cur(
                    seqv_atleta["id"],
                    iso["id"],
                    "relacao_tematica",
                    "inferida",
                    "Esporte na SEQV, no PPA e na ISO: edições, permanência e área/instalações. Sem equivalência.",
                    seqv_atleta["sourceRecords"] + iso["sourceRecords"],
                    0.45,
                    0.4,
                )

    # IEGM PPA instrument-level
    iegm_ppa_qs = [e for e in entities if e.get("instrument") == "inst:iegm" and e.get("concept") == "conceito:ppa-como-instrumento"]
    for q in iegm_ppa_qs[:8]:
        cur(
            q["id"],
            "inst:ppa",
            "vinculacao",
            "documentada",
            "A pergunta do IEGM avalia o PPA como instrumento (metas, indicadores, diagnóstico). O arquivo do PPA é 2026–2029; várias perguntas citam o PPA 2022–2025. Não há chave comum entre a pergunta e um código de indicador do PPA.",
            q["sourceRecords"],
            0.8,
        )

    for a, b, typ, origin, just, evidence, conf, sim in curated:
        add_rel(a, b, typ, origin, just, evidence, conf, sim)

    # 23.01 contradiction relation
    e2201 = find_iso("37120", "22.01")
    e2204 = find_iso("37120", "22.04")
    e2302 = find_iso("37120", "23.02")
    if e2301 and e2204:
        add_rel(
            e2301["id"],
            e2204["id"],
            "contradicao_descricao",
            "documentada",
            "A metodologia de 23.01 na aba Todas as normas é o mesmo texto da metodologia de 22.04 (taxa de conformidade do tratamento de esgoto). O título de 23.01 na aba 37120 fala em coleta de águas residuais.",
            e2301["sourceRecords"] + e2204["sourceRecords"],
            0.9,
        )
    if e2301 and e2201:
        add_rel(
            e2301["id"],
            e2201["id"],
            "contradicao_descricao",
            "documentada",
            "O título de 23.01 na aba 37120 é quase o mesmo de 22.01 (população atendida pela coleta de águas residuais), mas os resultados diferem.",
            e2301["sourceRecords"] + e2201["sourceRecords"],
            0.85,
        )
    if e2301 and e2302:
        add_rel(
            e2301["id"],
            e2302["id"],
            "contradicao_descricao",
            "documentada",
            "Os resultados de 23.01 (100, 100, 97,22) são iguais aos de 23.02 na mesma aba, embora títulos e metodologias declaradas sejam outros.",
            e2301["sourceRecords"] + e2302["sourceRecords"],
            0.8,
        )

    # diagnostics for anomalies and quality
    for eid, reason in ANOMALOUS.items():
        diagnostics.append(
            {
                "id": f"diag:anomalia:{eid}",
                "severity": "alta",
                "title": f"Resultado ou descrição bloqueados — {eid}",
                "detail": reason,
                "evidence": next((e.get("sourceRecords") for e in entities if e["id"] == eid), []),
                "origin": "documentada",
            }
        )
    diagnostics.append(
        {
            "id": "diag:ppa:texto-deslocado",
            "severity": "alta",
            "title": "Descrições deslocadas na aba de leitura do PPA",
            "detail": f"{deslocados} linhas de indicador na aba de leitura têm descrição diferente da lista oficial. A descrição adotada é a da aba Descricao_Unidade_Medida.",
            "evidence": ["reg:ppa:leitura:84", "reg:ppa:leitura:81", "reg:ppa:lista:57", "reg:ppa:lista:98"],
            "origin": "documentada",
        }
    )
    diagnostics.append(
        {
            "id": "diag:iso:codigo-data",
            "severity": "media",
            "title": "Códigos ISO convertidos em data pelo Excel",
            "detail": "Nas abas de norma, vários códigos foram gravados como data. A reconstrução usa dia.mês (e ano com 2 dígitos quando o ano não é 2025).",
            "evidence": ["reg:iso:37120:2"],
            "origin": "documentada",
        }
    )
    diagnostics.append(
        {
            "id": "diag:ausentes",
            "severity": "info",
            "title": "Bases não entregues nesta fase",
            "detail": "ODS, PDDI, Plano de Gestão, Planos Municipais, POP e PE das demais secretarias não foram carregados. Não há planejamento de bases novas nesta entrega. O PDDI aparece só como menção.",
            "evidence": [],
            "origin": "documentada",
        }
    )
    iso37125_sem = [e for e in entities if e.get("instrument") == "inst:iso37125" and not e.get("organization")]
    if iso37125_sem:
        diagnostics.append(
            {
                "id": "diag:iso37125:sem-secretaria",
                "severity": "media",
                "title": "ISO 37125 com indicadores sem secretaria",
                "detail": f"{len(iso37125_sem)} indicadores da ISO 37125 estão sem organização responsável na planilha.",
                "evidence": [e["sourceRecords"][0] for e in iso37125_sem],
                "origin": "documentada",
            }
        )

    # analyses
    analyses = [
        {
            "id": "an:metodo",
            "title": "Método de classificação e cruzamento",
            "author": "IA do Cursor",
            "date": GENERATED_AT,
            "method": [
                "Carga fiel de todas as abas, com registro de origem (arquivo, aba, linha).",
                "Normalização só na entidade: código ISO reconstruído, descrição PPA pela lista oficial, organizações unificadas por apelido.",
                "Tema ISO usa o segmento documentado da aba Todas as normas quando existe. ISO 37125 não tem segmento; o tema foi inferido pelo título.",
                "Tema IEGM usa o grupo documentado. Tipo pergunta/requisito/indicador e conceito foram lidos no texto de cada uma das 894 linhas.",
                "Tema PPA usa o programa documentado; conceito e tipo entrega vs indicador foram lidos na descrição oficial.",
                "Gêmeos ISO: título normalizado igual. Equivalência nunca confirmada nesta entrega.",
                "Cruzamentos entre instrumentos: pares curados após leitura, sempre com evidência de arquivo/aba/linha.",
                "Resultados anômalos e o 23.01 ficam bloqueados para análise.",
            ],
            "limits": [
                "Não houve consulta à norma ISO externa, ao manual do IEGM nem à lei do PPA.",
                "A ISO 37125 não tem resultado nem metodologia; qualquer par com ela fica em evidência insuficiente ou candidato.",
                "Ações do PPA não têm nome; o nome-chave não descreve o conteúdo da ação.",
                "Similaridade numérica (ex.: SAMU 37) não foi tratada como prova de equivalência.",
            ],
        },
        {
            "id": "an:23.01",
            "title": "ISO 37120 23.01 — ambiguidade restante",
            "author": "IA do Cursor",
            "date": GENERATED_AT,
            "decisionApplied": "Usar a metodologia da aba Todas as normas, conforme decisão confirmada.",
            "findings": [
                "Aba 37120, linha 123: título 'Percentual da população da cidade atendida pela coleta de águas residuais'. Resultados 100, 100 e 97,22.",
                "Aba Todas as normas, linha 123: metodologia de taxa de conformidade do tratamento de esgoto, texto idêntico ao de 22.04. Segmento: Água.",
                "Aba 37120, linha 119 (22.01): título quase igual ao de 23.01, resultados 99,74 / 95,5 / 95,53, metodologia de coleta de esgoto.",
                "Aba 37120, linha 122 (22.04): título de taxa de conformidade, resultados 57,4 / 60 / 75.",
                "Aba 37120, linha 124 (23.02): resultados iguais aos de 23.01 (100, 100, 97,22), título de acesso a água melhorada.",
            ],
            "ambiguity": "A decisão manda seguir Todas as normas, mas essa metodologia copia 22.04, o segmento é Água e a série copia 23.02. O conflito entre abas é real e permanece sinalizado. O indicador está bloqueado para análise.",
        },
        {
            "id": "an:desemprego",
            "title": "Taxa de desemprego ISO 37120 e 37125",
            "status": "evidencia_insuficiente",
            "origin": "documentada no título; equivalência em aberto",
            "detail": "ISO 37120 05.01 tem metodologia com idade ativa, força de trabalho e resultados. ISO 37125 07.01 repete o título, sem metodologia e sem resultado. Candidato a gêmeo, não equivalente confirmado.",
        },
        {
            "id": "an:samu",
            "title": "SAMU no IEGM e no PPA",
            "status": "equivalencia_parcial_pendente",
            "origin": "inferida",
            "detail": "Ver relação curada SAMU. Valor 37 coincide; critérios diferem.",
        },
        {
            "id": "an:led",
            "title": "LED no PPA e consumo ISO",
            "status": "contribuicao_inferida",
            "origin": "inferida",
            "detail": "PPA 128 vs ISO 37120 07.06 / 37125 06.04 / 37122 07.07. Contribuição é hipótese.",
        },
    ]

    # counts
    counts = {
        "sourceRecords": len(records),
        "entities": len(entities),
        "indicators": sum(1 for e in entities if e["type"] == "Indicador"),
        "questions": sum(1 for e in entities if e["type"] == "Pergunta"),
        "requirements": sum(1 for e in entities if e["type"] == "Requisito"),
        "ppaActions": len(acoes),
        "ppaRevenues": len(receitas),
        "ppaPrograms": len(ppa_programs),
        "organizations": len(organizations),
        "themes": len(themes),
        "concepts": len(concepts),
        "results": len(results),
        "relations": len(relations),
        "relationsDocumented": sum(1 for r in relations if r["origin"] == "documentada"),
        "relationsInferred": sum(1 for r in relations if r["origin"] == "inferida"),
        "twinCandidates": sum(1 for r in relations if r["type"] in {"candidato_gemeo", "evidencia_insuficiente"} and r["from"].startswith("ind:iso")),
        "isoTitleTwins": len(twin_pairs),
        "pendingValidation": sum(1 for r in relations if r["status"] == "pendente"),
        "diagnostics": len(diagnostics),
        "blockedIndicators": sum(1 for e in entities if e.get("blockedForAnalysis")),
        "ppaShiftedDescriptions": deslocados,
        "iegmRows": sum(1 for r in records if r["instrument"] == "iegm"),
        "isoIndicators": len(iso_inds),
        "seqvStrategies": len(seqv_strats),
    }

    # catalog compact for UI
    catalog_entities = []
    for e in entities:
        catalog_entities.append(
            {
                "id": e["id"],
                "type": e["type"],
                "name": e.get("name") or e.get("sigla"),
                "instrument": e.get("instrument"),
                "code": e.get("code"),
                "theme": e.get("theme"),
                "concept": e.get("concept"),
                "organization": e.get("organization"),
                "blockedForAnalysis": e.get("blockedForAnalysis", False),
            }
        )

    validations = [
        {
            "id": f"val:{r['id']}",
            "relation": r["id"],
            "status": "pendente" if r["status"] == "pendente" else r["status"],
            "humanDecision": None,
        }
        for r in relations
        if r["status"] == "pendente"
    ]

    ontology = {
        "version": ONTOLOGY_VERSION,
        "generatedAt": GENERATED_AT,
        "types": [
            "Instrumento",
            "Versao",
            "RegistroOrigem",
            "Tema",
            "Subtema",
            "Conceito",
            "Pergunta",
            "Indicador",
            "Requisito",
            "Estrategia",
            "Perspectiva",
            "Meta",
            "Programa",
            "Acao",
            "PlanoDeAcao",
            "Organizacao",
            "FonteDeDados",
            "Sistema",
            "Variavel",
            "Metodologia",
            "Resultado",
            "Receita",
            "Comentario",
            "Relacao",
        ],
        "relationTypes": [
            "equivalencia",
            "equivalencia_parcial",
            "decomposicao",
            "dependencia",
            "contribuicao",
            "relacao_tematica",
            "hierarquia",
            "responsabilidade",
            "mensuracao",
            "vinculacao",
            "dependencia_pergunta",
            "mesmo_codigo_programas_distintos",
            "contradicao_descricao",
            "candidato_gemeo",
            "evidencia_insuficiente",
        ],
        "notes": "ODS, PDDI, PG, PM e POP não foram povoados. Pessoa nomeada do BSC não entra como entidade.",
    }

    KNOW.mkdir(parents=True, exist_ok=True)
    dump(KNOW / "ontology.json", ontology, pretty=True)
    dump(KNOW / "instruments.json", {"instruments": instruments, "versions": versions}, pretty=True)
    dump(KNOW / "organizations.json", list(organizations.values()), pretty=True)
    dump(KNOW / "themes.json", list(themes.values()), pretty=True)
    dump(KNOW / "concepts.json", list(concepts.values()))
    dump(KNOW / "entities.json", entities)
    dump(KNOW / "results.json", results)
    dump(KNOW / "relations.json", relations)
    dump(KNOW / "diagnostics.json", diagnostics, pretty=True)
    dump(KNOW / "analyses.json", analyses, pretty=True)
    dump(KNOW / "validations.json", validations)
    dump(KNOW / "catalog.json", catalog_entities)
    dump(
        KNOW / "manifest.json",
        {
            "ontologyVersion": ONTOLOGY_VERSION,
            "generatedAt": GENERATED_AT,
            "sources": list(FILES.values()),
            "counts": counts,
            "qualityRules": [
                "Não inventar dados ausentes.",
                "Diferenciar documentado vs inferido.",
                "PPA: descrição oficial da lista; leitura pode estar deslocada.",
                "ISO 23.01: metodologia de Todas as normas, com ambiguidade sinalizada.",
                "Resultados anômalos bloqueados para análise.",
                "BSC SEQV: só unidade, sem pessoas.",
            ],
        },
        pretty=True,
    )
    dump(RAW / "counts-preview.json", counts, pretty=True)
    return counts, twin_pairs


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    KNOW.mkdir(parents=True, exist_ok=True)
    records, sheets = import_all()
    counts, twins = build(records)
    print(json.dumps({"sheets": sheets, "counts": counts, "isoTitleTwinPairs": len(twins)}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
