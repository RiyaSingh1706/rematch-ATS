import pytest
from google.genai import Client, _transformers

from app.schemas.blocker import SuggestedBlocker
from app.schemas.evidence import Evidence
from app.schemas.job_description import JobDescription
from app.schemas.outreach import ClaimCheck, Drafts
from app.schemas.resume import ResumeProfile


@pytest.mark.parametrize("schema", [ResumeProfile, SuggestedBlocker, JobDescription, Evidence, Drafts, ClaimCheck])
def test_gemini_accepts_the_form_of_every_answer(schema):
    """Gemini knows fewer types than Python does. This finds a form it would refuse, without calling it."""
    _transformers.t_schema(Client(api_key="test")._api_client, schema)
