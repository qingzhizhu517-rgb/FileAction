"""Incrementally expose only the top-level JSON summary string."""
import json

class SummaryStream:
    def __init__(self):
        self.depth = 0
        self.in_string = False
        self.escaped = False
        self.role = None
        self.raw = ''
        self.key = None
        self.expected = 'key'
        self.finished = False
        self.summary_raw = ''
        self.last = ''

    def feed(self, text):
        for char in text:
            if self.in_string:
                if self.escaped:
                    self.raw += char
                    self.escaped = False
                elif char == '\\':
                    self.raw += char
                    self.escaped = True
                elif char == '"':
                    self.in_string = False
                    if self.role == 'key':
                        try: self.key = json.loads('"' + self.raw + '"')
                        except ValueError: self.key = None
                        self.expected = 'colon'
                    elif self.role == 'summary':
                        self.finished = True
                        self.summary_raw = self.raw
                        self.expected = 'after'
                    self.role = None
                else:
                    self.raw += char
                continue
            if char == '"':
                self.in_string = True
                self.raw = ''
                self.role = ('key' if self.depth == 1 and self.expected == 'key' else
                             'summary' if self.depth == 1 and self.expected == 'value' and self.key == 'summary' and not self.finished else 'other')
            elif char in '{[':
                self.depth += 1
            elif char in '}]':
                self.depth -= 1
            elif self.depth == 1 and char == ':':
                self.expected = 'value'
            elif self.depth == 1 and char == ',':
                self.expected = 'key'
        if self.role != 'summary' and not self.finished:
            return None
        # During incomplete escapes wait until the JSON string can be decoded.
        try: value = json.loads('"' + (self.summary_raw if self.finished else self.raw) + '"')
        except (ValueError, UnicodeDecodeError): return None
        if value and 0xD800 <= ord(value[-1]) <= 0xDBFF: value = value[:-1]
        try: value.encode('utf-8')
        except UnicodeEncodeError: return None
        if len(value) > 4000 or value == self.last: return None
        self.last = value
        return value
