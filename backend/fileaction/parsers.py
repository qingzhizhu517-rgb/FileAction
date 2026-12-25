from __future__ import annotations

import hashlib
import io
import os
import subprocess
import tempfile
import zipfile
from pathlib import Path, PurePath
from uuid import uuid4

from .schemas import Document, Segment

MAX_BYTES = 10 * 1024 * 1024
# 正式版允许较长材料：约 100 页普通文字 PDF；最终模型请求仍受上下文预算保护。
MAX_TEXT = 1000000
MAX_PDF_PAGES = 100
MAX_UNZIPPED = 10 * 1024 * 1024


class ParseError(ValueError):
    pass


def _finish(name: str, segments: list[Segment], digest: bytes, warnings: list[str] | None = None) -> Document:
    if not segments:
        raise ParseError("文件为空或没有可提取文本")
    text_len = sum(len(s.text) for s in segments)
    if text_len > MAX_TEXT:
        raise ParseError("提取文本超过 1,000,000 字符限制")
    return Document(id=str(uuid4()), name=PurePath(name).name or "文件", hash=hashlib.sha256(digest).hexdigest(), segments=segments, warnings=warnings or [])


def _text_segments(text: str) -> list[Segment]:
    if not text.strip():
        return []
    segments: list[Segment] = []
    total = 0
    for i, line in enumerate(text.splitlines(), 1):
        if not line.strip():
            continue
        total += len(line)
        if total > MAX_TEXT:
            raise ParseError("提取文本超过 1,000,000 字符限制")
        segments.append(Segment(id=str(uuid4()), locator=f"第{i}行", text=line))
    return segments


def parse_document(filename: str, data: bytes) -> Document:
    if len(data) > MAX_BYTES:
        raise ParseError("文件超过 10 MiB 限制")
    suffix = PurePath(filename).suffix.lower()
    if suffix in (".txt", ".md", ".markdown", ".csv", ".tsv", ".json", ".xml", ".html", ".htm", ".log"):
        try:
            text = data.decode("utf-8")
        except UnicodeDecodeError as exc:
            raise ParseError("文本必须是 UTF-8 编码") from exc
        if "\x00" in text:
            raise ParseError("文本内容疑似二进制文件")
        if not text.strip():
            raise ParseError("空文件")
        return _finish(filename, _text_segments(text), data)
    if suffix == ".pdf":
        return _parse_pdf(filename, data)
    if suffix == ".docx":
        return _parse_docx(filename, data)
    if suffix in (".pptx", ".ppsx"):
        return _parse_pptx(filename, data)
    if suffix in (".xlsx", ".xlsm"):
        return _parse_xlsx(filename, data)
    if suffix in (".ppt", ".pps", ".doc", ".xls"):
        return _parse_legacy_office(filename, data, suffix)
    raise ParseError("暂不支持该文件格式")


def _parse_pdf(filename: str, data: bytes) -> Document:
    try:
        from pypdf import PdfReader
        reader = PdfReader(io.BytesIO(data), strict=False)
    except Exception as exc:
        raise ParseError("PDF 无法读取，可能是加密或内容损坏") from exc
    try:
        if reader.is_encrypted:
            raise ParseError("PDF 加密文件无法读取")
        if len(reader.pages) > MAX_PDF_PAGES:
            raise ParseError("PDF 超过 100 页限制")
    except ParseError:
        raise
    except Exception as exc:
        raise ParseError("PDF 加密或内容损坏，无法读取") from exc
    segments: list[Segment] = []
    total_chars = 0
    warnings: list[str] = []
    for page_no, page in enumerate(reader.pages, 1):
        try:
            text = page.extract_text() or ""
        except Exception:
            text = ""
        lines = _text_segments(text)
        if not lines:
            warnings.append(f"第{page_no}页没有可提取文本")
        for line in lines:
            total_chars += len(line.text)
            if total_chars > MAX_TEXT:
                raise ParseError("提取文本超过 1,000,000 字符限制")
            segments.append(line.model_copy(update={"locator": f"第{page_no}页 {line.locator}"}))
    return _finish(filename, segments, data, warnings)


def _parse_docx(filename: str, data: bytes) -> Document:
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            total = sum(info.file_size for info in archive.infolist())
            if total > MAX_UNZIPPED:
                raise ParseError("DOCX 解压内容超过 10 MiB 限制")
            if "word/document.xml" not in archive.namelist():
                raise ParseError("DOCX 内容不完整")
        from docx import Document as DocxDocument
        source = DocxDocument(io.BytesIO(data))
    except ParseError:
        raise
    except Exception as exc:
        raise ParseError("DOCX 无法读取或内容损坏") from exc
    segments: list[Segment] = []
    total_chars = 0
    for index, paragraph in enumerate(source.paragraphs, 1):
        text = paragraph.text.strip()
        if text:
            total_chars += len(text)
            if total_chars > MAX_TEXT:
                    raise ParseError("提取文本超过 300,000 字符限制")
            segments.append(Segment(id=str(uuid4()), locator=f"第{index}段", text=text))
    for table_no, table in enumerate(source.tables, 1):
        for row_no, row in enumerate(table.rows, 1):
            for col_no, cell in enumerate(row.cells, 1):
                text = cell.text.strip()
                if text:
                    total_chars += len(text)
                    if total_chars > MAX_TEXT:
                        raise ParseError("提取文本超过 1,000,000 字符限制")
                    segments.append(Segment(id=str(uuid4()), locator=f"第{table_no}个表格第{row_no}行第{col_no}列", text=text))
    return _finish(filename, segments, data)


MAX_OFFICE_UNZIPPED = 100 * 1024 * 1024
MAX_SLIDES = 300
MAX_SHEET_CELLS = 50000


def _check_office_archive(data: bytes, required: str, label: str) -> None:
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            if sum(item.file_size for item in archive.infolist()) > MAX_OFFICE_UNZIPPED:
                raise ParseError(f"{label} 解压内容超过 100 MiB 限制")
            if required not in archive.namelist():
                raise ParseError(f"{label} 内容不完整")
    except ParseError:
        raise
    except (zipfile.BadZipFile, OSError, ValueError) as exc:
        raise ParseError(f"{label} 无法读取或内容损坏") from exc


def _parse_pptx(filename: str, data: bytes) -> Document:
    _check_office_archive(data, "ppt/presentation.xml", "PPTX")
    try:
        from pptx import Presentation
        presentation = Presentation(io.BytesIO(data))
        if len(presentation.slides) > MAX_SLIDES:
            raise ParseError("演示文稿超过 300 页限制")
        segments: list[Segment] = []
        warnings: list[str] = []
        total = 0
        def collect(shapes, page):
            nonlocal total
            for shape in shapes:
                if shape.shape_type == 6:
                    collect(shape.shapes, page)
                values = []
                if shape.has_text_frame:
                    values.extend(p.text.strip() for p in shape.text_frame.paragraphs if p.text.strip())
                if shape.has_table:
                    values.extend(cell.text.strip() for row in shape.table.rows for cell in row.cells if cell.text.strip())
                for value in values:
                    total += len(value)
                    if total > MAX_TEXT:
                        raise ParseError("提取文本超过 1,000,000 字符限制")
                    segments.append(Segment(id=str(uuid4()), locator=f"第{page}页", text=value))
        for page, slide in enumerate(presentation.slides, 1):
            before = len(segments)
            collect(slide.shapes, page)
            if len(segments) == before:
                warnings.append(f"第{page}页没有可提取文本，图片内文字暂不识别")
        return _finish(filename, segments, data, warnings)
    except ParseError:
        raise
    except Exception as exc:
        raise ParseError("PPTX 无法读取或内容损坏") from exc


def _parse_xlsx(filename: str, data: bytes) -> Document:
    _check_office_archive(data, "xl/workbook.xml", "Excel")
    try:
        from openpyxl import load_workbook
        book = load_workbook(io.BytesIO(data), read_only=True, data_only=True, keep_links=False)
        segments: list[Segment] = []
        total = visited = 0
        try:
            for sheet in book.worksheets:
                if (sheet.max_column or 0) > 256 or (sheet.max_row or 0) > 50000:
                    raise ParseError("表格行列范围过大")
                for row_number, row in enumerate(sheet.iter_rows(), start=1):
                    visited += len(row)
                    if visited > MAX_SHEET_CELLS:
                        raise ParseError("表格超过 50,000 个单元格限制")
                    values = [f"{cell.coordinate}: {cell.value}" for cell in row if cell.value is not None]
                    if values:
                        value = " | ".join(values)
                        total += len(value)
                        if total > MAX_TEXT:
                            raise ParseError("提取文本超过 1,000,000 字符限制")
                        segments.append(Segment(id=str(uuid4()), locator=f"工作表 {sheet.title} 第{row_number}行", text=value))
        finally:
            book.close()
        return _finish(filename, segments, data, ["公式显示为文件中保存的计算结果；图片内文字暂不识别"])
    except ParseError:
        raise
    except Exception as exc:
        raise ParseError("Excel 文件无法读取或内容损坏") from exc


def _parse_legacy_office(filename: str, data: bytes, suffix: str) -> Document:
    target = {".ppt": ".pptx", ".pps": ".pptx", ".doc": ".docx", ".xls": ".xlsx"}[suffix]
    with tempfile.TemporaryDirectory(prefix="fileaction-office-") as directory:
        root = Path(directory)
        source = root / ("input" + suffix)
        source.write_bytes(data)
        profile = (root / "profile").as_uri()
        try:
            completed = subprocess.run(
                ["libreoffice", "-env:UserInstallation=" + profile, "--headless", "--convert-to", target[1:], "--outdir", directory, str(source)],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=45,
                env={"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "HOME": directory, "LANG": "C.UTF-8"},
                check=False,
            )
            output = root / ("input" + target)
            if completed.returncode or not output.is_file() or output.stat().st_size > MAX_BYTES:
                raise ParseError("旧版 Office 文件无法转换，请另存为新版格式后重试")
            converted = output.read_bytes()
            parsed = {".pptx": _parse_pptx, ".docx": _parse_docx, ".xlsx": _parse_xlsx}[target](filename, converted)
            return parsed.model_copy(update={"hash": hashlib.sha256(data).hexdigest()})
        except (OSError, subprocess.TimeoutExpired) as exc:
            raise ParseError("旧版 Office 文件无法转换，请另存为新版格式后重试") from exc
