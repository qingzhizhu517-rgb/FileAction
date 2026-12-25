"""Synthetic scheduler tests; no cloud calls."""
from unittest.mock import AsyncMock
from uuid import UUID, uuid4

import pytest


@pytest.mark.asyncio
async def test_scheduler_processes_pending_owner_in_tenant_scope():
    from fileaction.documents.cleanup_scheduler import CleanupScheduler

    owner = uuid4()
    dispatcher = AsyncMock()
    dispatcher.pending_owners.return_value = [owner]
    worker = AsyncMock()
    worker.run_once.return_value = {"status": "succeeded"}
    scheduler = CleanupScheduler(dispatcher, worker)

    assert await scheduler.tick() is True
    actor = worker.run_once.await_args.args[0]
    assert actor.user_id == owner
    assert actor.session_id == UUID(int=0)


@pytest.mark.asyncio
async def test_scheduler_reports_idle_when_no_work_exists():
    from fileaction.documents.cleanup_scheduler import CleanupScheduler

    dispatcher = AsyncMock()
    dispatcher.pending_owners.return_value = []
    worker = AsyncMock()
    assert await CleanupScheduler(dispatcher, worker).tick() is False
    worker.run_once.assert_not_awaited()


@pytest.mark.asyncio
async def test_one_owner_failure_does_not_block_other_owners():
    from fileaction.documents.cleanup_scheduler import CleanupScheduler

    first, second = uuid4(), uuid4()
    dispatcher = AsyncMock()
    dispatcher.pending_owners.return_value = [first, second]
    worker = AsyncMock()
    worker.run_once.side_effect = [RuntimeError('synthetic'), {'status': 'succeeded'}]
    assert await CleanupScheduler(dispatcher, worker).tick() is True
    assert worker.run_once.await_count == 2
