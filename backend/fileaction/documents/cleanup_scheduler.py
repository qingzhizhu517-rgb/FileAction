"""Schedule exact COS cleanup using the restricted dispatcher and tenant roles."""
from __future__ import annotations

from uuid import UUID

from sqlalchemy import text

from fileaction.db.session import ActorContext


class CleanupQueue:
    def __init__(self, dispatcher):
        self.dispatcher = dispatcher

    async def pending_owners(self):
        # The dispatcher can read scheduling metadata only, never object keys.
        async with self.dispatcher() as session:
            result = await session.execute(text("""
                SELECT owner_id FROM blob_cleanup_jobs
                WHERE status IN ('queued', 'pending', 'running', 'failed')
                GROUP BY owner_id ORDER BY random() LIMIT 100
            """))
            return list(result.scalars())


class CleanupScheduler:
    def __init__(self, queue, worker):
        self.queue = queue
        self.worker = worker

    async def tick(self):
        active = False
        for owner in await self.queue.pending_owners():
            actor = ActorContext(owner, UUID(int=0))
            try:
                await self.worker.recover_stale(actor)
                outcome = await self.worker.run_once(actor)
                active = active or outcome['status'] == 'succeeded'
            except Exception:
                # Do not log object keys, credentials, or provider responses.
                print('CLEANUP_OWNER_ERROR', flush=True)
        return active
