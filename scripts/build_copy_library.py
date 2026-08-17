#!/usr/bin/env python3
"""Convert the reviewed content workbook into the H5 runtime JSON library."""

from __future__ import annotations

import json
import re
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET


ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SOURCE = ROOT / "山海数智导览-全库合并终审-20260814.xlsx"
DEFAULT_OUTPUT = ROOT / "assets/data/copy-library.json"

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
REL_NS = {"r": "http://schemas.openxmlformats.org/package/2006/relationships"}
DOC_REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"

COMPANION_MAP = {
    "自己逛": "独自探索",
    "社恐独行": "独自探索",
    "实用攻略": "独自探索",
    "知识科普": "独自探索",
    "和朋友": "好友同行",
    "朋友": "好友同行",
    "和闺蜜": "好友同行",
    "同学结伴": "好友同行",
    "和同学结伴": "好友同行",
    "外国朋友": "好友同行",
    "和陌生人": "好友同行",
    "和艺术同好": "好友同行",
    "闺蜜同行": "好友同行",
    "拍照打卡": "好友同行",
    "生活方式": "好友同行",
    "亲子同行": "亲子同行",
    "亲子": "亲子同行",
    "一家三口": "亲子同行",
    "带娃约朋友": "亲子同行",
    "带娃和外公": "亲子同行",
    "带娃和外婆": "亲子同行",
    "独自带娃": "亲子同行",
    "亲子结伴": "亲子同行",
    "娃带同学": "亲子同行",
    "亲子遛娃": "亲子同行",
    "情侣": "情侣同行",
    "情侣或家人": "情侣同行",
    "带爸妈": "长辈同行",
    "带长辈": "长辈同行",
    "带外婆": "长辈同行",
    "带爷爷": "长辈同行",
    "带外公": "长辈同行",
    "带姥爷": "长辈同行",
    "家人": "家人同行",
    "和家人": "家人同行",
    "三代同游": "家人同行",
    "一家人": "家人同行",
    "哥哥带妹妹": "家人同行",
}

CATEGORY_MAP = {
    "看展攻略": "观展攻略",
    "票务预算": "观展攻略",
    "外地游客": "观展攻略",
    "实时问答": "现场问答",
    "AI讲解体验": "智能导览",
    "数字人陪伴": "智能导览",
    "文物深度解读": "文物解读",
    "文明谱系": "文明故事",
    "打卡出片": "拍照打卡",
    "亲子研学": "亲子探索",
    "活动引流": "活动资讯",
}

V4_CATEGORY_MAP = {
    "实用攻略": "观展攻略",
    "知识科普": "文物解读",
    "拍照打卡": "拍照打卡",
    "亲子遛娃": "亲子探索",
    "生活方式": "活动资讯",
}

STYLE_MAP = {
    "真实分享": "真实分享",
    "轻松活泼": "轻松活泼",
    "攻略收藏": "攻略收藏",
    "专业克制": "专业克制",
    "强网感": "强网感",
}

FIELD_MAP = {
    "ID": "id",
    "标题": "title",
    "正文模板": "body",
    "同行标签": "companion",
    "角度标签": "angle",
    "素材标签": "material",
    "风格标签": "style",
    "内容分类": "category",
    "表达口吻": "tone",
    "网感等级": "vibe",
    "事实版本": "factVersion",
    "状态": "status",
    "生效日期": "effectiveDate",
    "失效日期": "expiryDate",
    "真实经历": "realExperience",
    "来源": "source",
    "审核人": "reviewer",
    "审核状态": "reviewStatus",
    "更新时间": "updatedAt",
}


def column_index(reference: str) -> int:
    letters = re.match(r"[A-Z]+", reference).group(0)
    result = 0
    for char in letters:
        result = result * 26 + ord(char) - 64
    return result - 1


def read_rows(path: Path) -> list[dict[str, str]]:
    with zipfile.ZipFile(path) as archive:
        shared = []
        if "xl/sharedStrings.xml" in archive.namelist():
            root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
            for item in root.findall("m:si", NS):
                shared.append("".join(node.text or "" for node in item.iterfind(".//m:t", NS)))

        workbook = ET.fromstring(archive.read("xl/workbook.xml"))
        first_sheet = workbook.find("m:sheets/m:sheet", NS)
        relationship_id = first_sheet.attrib[f"{{{DOC_REL_NS}}}id"]
        relationships = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        target = next(
            rel.attrib["Target"]
            for rel in relationships.findall("r:Relationship", REL_NS)
            if rel.attrib["Id"] == relationship_id
        )
        sheet_path = target.lstrip("/")
        if not sheet_path.startswith("xl/"):
            sheet_path = "xl/" + sheet_path
        sheet = ET.fromstring(archive.read(sheet_path))

    values: list[list[str]] = []
    for row in sheet.findall(".//m:sheetData/m:row", NS):
        cells: dict[int, str] = {}
        for cell in row.findall("m:c", NS):
            index = column_index(cell.attrib["r"])
            cell_type = cell.attrib.get("t")
            if cell_type == "inlineStr":
                value = "".join(node.text or "" for node in cell.iterfind(".//m:t", NS))
            else:
                value_node = cell.find("m:v", NS)
                value = value_node.text if value_node is not None and value_node.text else ""
                if cell_type == "s" and value:
                    value = shared[int(value)]
            cells[index] = value.strip()
        if cells:
            width = max(cells) + 1
            values.append([cells.get(index, "") for index in range(width)])

    headers = values[0]
    return [
        {header: row[index] if index < len(row) else "" for index, header in enumerate(headers)}
        for row in values[1:]
        if any(row)
    ]


def split_tags(value: str) -> list[str]:
    return [part.strip() for part in value.split("|") if part.strip()]


def normalize(row: dict[str, str]) -> dict[str, object]:
    raw_companion = row["同行标签"]
    raw_category = row["内容分类"]
    raw_style = row["风格标签"]

    if raw_companion not in COMPANION_MAP:
        raise ValueError(f"Unmapped companion label: {raw_companion!r}")
    if raw_style not in STYLE_MAP:
        raise ValueError(f"Unmapped style label: {raw_style!r}")

    if raw_category in CATEGORY_MAP:
        category = CATEGORY_MAP[raw_category]
    elif raw_category in {"图文", "视频"} and raw_companion in V4_CATEGORY_MAP:
        category = V4_CATEGORY_MAP[raw_companion]
    else:
        raise ValueError(f"Unmapped category: {raw_category!r} / {raw_companion!r}")

    item: dict[str, object] = {
        target: row[source]
        for source, target in FIELD_MAP.items()
    }
    item.update(
        {
            "hashtags": split_tags(row["话题标签"]),
            "companion": COMPANION_MAP[raw_companion],
            "category": category,
            "style": STYLE_MAP[raw_style],
            "factExposure": split_tags(row["事实露出"]),
            "opsTags": split_tags(row["运营标签"]),
            "factRefs": split_tags(row["事实引用"]),
            "rawCompanion": raw_companion,
            "rawCategory": raw_category,
            "rawStyle": raw_style,
        }
    )
    return item


def main() -> None:
    source = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else DEFAULT_SOURCE
    output = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else DEFAULT_OUTPUT
    rows = read_rows(source)
    records = [normalize(row) for row in rows]

    ids = [record["id"] for record in records]
    if len(records) != 1700:
        raise ValueError(f"Expected 1700 records, found {len(records)}")
    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate IDs found in content library")
    for record in records:
        for required in ("id", "title", "body", "hashtags", "companion", "category", "style"):
            if not record[required]:
                raise ValueError(f"Missing {required} in {record['id']}")

    output.parent.mkdir(parents=True, exist_ok=True)
    # Keep the runtime payload compact; this file is downloaded on mobile H5.
    output.write_text(
        json.dumps(records, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {len(records)} records to {output}")


if __name__ == "__main__":
    main()
