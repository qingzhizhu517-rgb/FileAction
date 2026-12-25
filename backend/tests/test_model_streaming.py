import json
import pytest
import httpx
from fileaction.agent.gateway import JsonGateway
from fileaction.agent.contracts import AgentError

@pytest.mark.asyncio
async def test_stream_emits_summary_before_response_finishes():
    events=[]
    async def handler(request):
        body=json.loads(request.content)
        assert body['stream'] is True
        async def chunks():
            for part in ['{"summary":"# 合成', '\\n\\n- 第一项', '","claims":[],"questions":[],"memory_candidates":[],"action_candidates":[],"unknowns":[],"coverage":"full_selected_text","artifact":null}']:
                yield ('data: '+json.dumps({'choices':[{'delta':{'content':part},'finish_reason':None}]})+'\n\n').encode()
            assert any('第一项' in value for value in events)
            yield b'data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n'
        return httpx.Response(200,headers={'content-type':'text/event-stream'},stream=Stream(chunks()))
    class Stream(httpx.AsyncByteStream):
        def __init__(self,iterator): self.iterator=iterator
        async def __aiter__(self):
            async for part in self.iterator: yield part
    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        answer=await JsonGateway('https://synthetic.invalid/v1','synthetic','synthetic',client=client).generate_stream('policy',{},lambda value: record(events,value))
    assert answer['summary']=='# 合成\n\n- 第一项'
    assert events[-1]==answer['summary']

async def record(events,value): events.append(value)

@pytest.mark.asyncio
async def test_stream_rejects_truncated_or_invalid_content():
    async def handler(request):
        return httpx.Response(200,text='data: {"choices":[{"delta":{"content":"{}"},"finish_reason":"length"}]}\n\ndata: [DONE]\n\n',headers={'content-type':'text/event-stream'})
    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        with pytest.raises(AgentError,match='MODEL_TRUNCATED'):
            await JsonGateway('https://synthetic.invalid/v1','synthetic','synthetic',client=client).generate_stream('policy',{},lambda value: record([],value))

def test_incremental_summary_handles_escaped_unicode_and_ignores_nested_fields():
    from fileaction.agent.summary_stream import SummaryStream
    parser=SummaryStream()
    assert parser.feed('{"nested":{"summary":"不要显示"},"summary":"你好\\u4') is None or parser.last == '你好'
    text=parser.feed('e16\\u754c，\\"合成\\"')
    assert text == '你好世界，“合成”'.replace('“', '"').replace('”','"')
    assert parser.feed('","other":"保密"}') is None

def test_incremental_summary_never_reports_nested_or_oversize_text():
    from fileaction.agent.summary_stream import SummaryStream
    parser=SummaryStream()
    assert parser.feed('{"nested":{"summary":"hidden"},"other":"summary"}') is None
    parser=SummaryStream()
    assert parser.feed('{"summary":"'+'x'*4001) is None
