import re
from fastapi import Header, HTTPException

SESSION_RE=re.compile(r'^[A-Za-z0-9._:-]{1,128}$')
def get_session_id(x_session_id: str='default'):
    if not x_session_id: return 'default'
    if not SESSION_RE.fullmatch(x_session_id): raise HTTPException(status_code=400,detail='Invalid X-Session-ID.')
    return x_session_id
