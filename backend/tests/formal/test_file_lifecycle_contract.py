import base64
from uuid import uuid4

import pytest
from pydantic import ValidationError

from fileaction.documents.dto import DocumentDeleteRequest, DocumentMetadataPatch
from fileaction.documents.service import DocumentService
from test_temporary import temporary


def test_metadata_and_delete_dtos_reject_owner_or_unknown_fields():
    with pytest.raises(ValidationError):
        DocumentMetadataPatch(name="合成通知", expected_revision=1, owner_id="other")
    with pytest.raises(ValidationError):
        DocumentDeleteRequest(expected_revision=1, impact_hash="0" * 64, confirmed=True, cascade=True)


@pytest.mark.asyncio
async def test_temporary_delete_impact_lists_and_revokes_dependent_resources(temporary):
    temporary, actor = temporary
    documents = DocumentService(temporary, cursor_secret="synthetic-secret")
    document = await temporary.create(actor, "document", {
        "id": str(uuid4()), "name": "合成.txt", "revision": 1, "retention": "temporary",
        "category": "uncategorized", "parse_status": "ready", "index_status": "ready",
        "current_version_id": str(uuid4()), "size_bytes": 4, "sha256": "0" * 64,
        "source_base64": base64.b64encode(b"test").decode(), "segments": [],
    })
    await temporary.create(actor, "workspace", {"id": str(uuid4()), "documents": [{"id": document.id}], "revision": 1})
    await temporary.create(actor, "run", {"document_id": document.id})
    await temporary.create(actor, "index", {"document_id": document.id})
    impact = await documents.deletion_impact(actor, document.id)
    assert impact["workspaces"] and impact["runs"] and impact["indexes"]
    await documents.delete(actor, document.id, expected_revision=1, impact_hash=impact["impact_hash"], confirmed=True)
    assert await temporary.list(actor, "run") == []
    assert await temporary.list(actor, "index") == []
    assert await temporary.list(actor, "document") == []
    await temporary.end_session(actor)


@pytest.mark.asyncio
async def test_temporary_delete_ignores_identifiers_mentioned_in_unrelated_text(temporary):
    store, actor = temporary
    documents = DocumentService(store, cursor_secret="synthetic-secret")
    doc = await store.create(actor, "document", {
        "id": str(uuid4()), "name": "合成.txt", "revision": 1, "retention": "temporary",
        "category": "uncategorized", "parse_status": "ready", "index_status": "ready",
        "current_version_id": str(uuid4()), "size_bytes": 4, "sha256": "0" * 64,
        "source_base64": base64.b64encode(b"test").decode(), "segments": [],
    })
    related = await store.create(actor, "run", {"document_id": doc.id})
    unrelated = await store.create(actor, "run", {"document_id": str(uuid4()), "message": doc.id})
    workspace = await store.create(actor, "workspace", {"id": str(uuid4()), "documents": [], "goal": f"仅在文字中提及 {doc.id}", "revision": 1})

    impact = await documents.deletion_impact(actor, doc.id)
    assert impact["runs"] == [related.id]
    assert impact["workspaces"] == []
    await documents.delete(actor, doc.id, expected_revision=1, impact_hash=impact["impact_hash"], confirmed=True)
    assert (await store.get(actor, "run", unrelated.id)).value["document_id"] != doc.id
    assert (await store.get(actor, "workspace", workspace.id)).value["documents"] == []
    await store.end_session(actor)


@pytest.mark.asyncio
async def test_delete_revokes_structured_sources_but_preserves_unrelated_user_text(temporary):
    store, actor = temporary
    documents = DocumentService(store, cursor_secret="synthetic-secret")
    doc = await store.create(actor, "document", {
        "id": str(uuid4()), "name": "合成.txt", "revision": 1, "retention": "temporary",
        "category": "uncategorized", "parse_status": "ready", "index_status": "ready",
        "current_version_id": str(uuid4()), "size_bytes": 4, "sha256": "0" * 64,
        "source_base64": base64.b64encode(b"test").decode(), "segments": [],
    })
    workspace = await store.create(actor, "workspace", {
        "id": str(uuid4()), "revision": 1, "documents": [{"id": doc.id}],
        "facts": [{"text": doc.id}, {"text": "源于文件", "source": {"document_id": doc.id}}],
        "answers": {"a": {"text": doc.id}, "b": {"sources": [{"document_id": doc.id}], "envelope": {"value": "合成"}}},
        "artifacts": [{"author_kind": "model", "body": doc.id}, {"author_kind": "model", "body": "合成", "sources": [{"document_id": doc.id}]}],
    })
    impact = await documents.deletion_impact(actor, doc.id)
    assert impact["workspaces"] == [workspace.id]
    await documents.delete(actor, doc.id, expected_revision=1, impact_hash=impact["impact_hash"], confirmed=True)
    value = (await store.get(actor, "workspace", workspace.id)).value
    assert value["documents"] == []
    assert "source_deleted" not in value["facts"][0]
    assert value["facts"][1]["source_deleted"] is True
    assert value["answers"]["a"]["text"] == doc.id
    assert value["answers"]["b"]["validity"] == "source_deleted"
    assert value["artifacts"][0]["body"] == doc.id
    assert value["artifacts"][1]["body"] is None
