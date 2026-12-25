from fileaction.runs.content import conversation_text


def test_conversation_retains_distinct_assistant_questions():
    assert conversation_text({'summary': '请告诉我截止时间。', 'questions': ['请告诉我截止时间。', '你想先做哪部分？']}) == '请告诉我截止时间。\n\n你想先做哪部分？'
