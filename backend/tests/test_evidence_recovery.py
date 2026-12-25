import pytest
from fileaction.agent.contracts import AgentError, validate_answer, validate_evidence

def context():
    return {'kind':'interpret','coverage':'full_selected_text','documents':[{'document_id':'d','document_version_id':'v','segments':[{'segment_id':'s','text':'截止时间尚未公布。','char_start':0,'location':'第1页'}]}],'facts':[]}

def answer():
    return {'summary':'用户已确认拥有相关经验。','claims':[{'id':'c1','text':'截止时间尚未公布。','kind':'document_fact','evidence':[{'type':'document','document_id':'d','version':'v','segment_id':'s','quote':'截止时间尚未公布'}]},{'id':'c2','text':'用户有相关经验。','kind':'user_fact','evidence':[{'type':'fact','fact_id':'invented','version':1}]}],'questions':['你打算如何使用该经验？'],'memory_candidates':[{'id':'m','text':'用户有经验','evidence':[{'type':'fact','fact_id':'invented','version':1}]}],'action_candidates':[],'unknowns':[],'coverage':'full_selected_text','artifact':None}

def test_unconfirmed_facts_are_removed_and_unsafe_summary_replaced():
    checked=validate_answer(answer(),context())
    assert [claim['id'] for claim in checked['claims']] == ['c1']
    assert checked['memory_candidates'] == []
    assert '用户已确认拥有相关经验' not in checked['summary']
    assert '截止时间尚未公布' in checked['summary']
    assert '无法核对' in checked['summary']
    assert checked['questions'] == []
    assert any('无法核对' in item for item in checked['unknowns'])

def test_invalid_document_reference_never_becomes_verified():
    value=answer();value['claims'][0]['evidence'][0]['document_id']='foreign'
    with pytest.raises(AgentError,match='EVIDENCE_INVALID'):
        validate_evidence(value['claims'][0]['evidence'],context())
    checked=validate_answer(value,context())
    assert checked['claims'] == []
    assert '暂不能提供可靠' in checked['summary']

def test_unverified_artifact_is_not_silently_published():
    value=answer();value['artifact']={'title':'合成','kind':'markdown','body':'错误成果'}
    c=context();c['kind']='generate_artifact'
    with pytest.raises(AgentError,match='EVIDENCE_INVALID'):
        validate_answer(value,c)
