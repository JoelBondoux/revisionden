"""Citations for A-Level Computer Science template items (OCR H446).

Lead ruling 2026-12-01 (docs/research/ocr-terms-2026-11.md): OCR grants no permission to republish
its specifications, so an item cites its OCR topic leaf by location only, with no quoted text, as
Pearson documents are cited (decision 0013). The quoted official support is the DfE subject content
for computer science, published under the Open Government Licence v3.0.
"""

import json
from pathlib import Path

_TREE = Path(__file__).resolve().parents[4] / "content/topic-trees/alevel-computer-science-ocr-h446.json"
DFE_URL = ("https://assets.publishing.service.gov.uk/media/5a7dbefb40f0b65d88634282/"
           "A_level_computer_science_subject_content.pdf")
DFE_SHA256 = "c9350aaa3f7eb4df070caa7e153f7df27cb4d5d2aeb44b83e6ebbbac64c8eee9"  # as fetched 2026-12-01


def ocr_location(topic: str) -> dict:
    """The topic leaf's own location citation, supporting the question."""
    def leaves(nodes):
        for node in nodes:
            yield from leaves(node["children"]) if "children" in node else [node]

    tree = json.loads(_TREE.read_text())
    leaf = next(n for n in leaves(tree["topics"]) if n["id"] == topic)
    # The leaf may also quote a DfE line that backs its topic; an item cites the OCR location.
    [citation] = [c for c in leaf["citations"] if "ocr.org.uk" in c["url"]]
    if citation["source_type"] != "location" or "quote" in citation:
        raise ValueError(f"{topic}: OCR is cited by location only")
    return {**citation, "supports": ["question"]}


def dfe(quote: str, location: str) -> dict:
    """A quoted line from the DfE subject content for computer science."""
    return {
        "source_type": "dfe_subject_content",
        "publisher": "Department for Education",
        "title": "GCE AS and A level subject content for computer science",
        "document_ref": "DFE-00359-2014 (April 2014)",
        "url": DFE_URL,
        "location": location,
        "quote": quote,
        "retrieved_at": "2026-12-01",
        "supports": ["question"],
        "sha256": DFE_SHA256,
    }


ANNEX_TOPICS = "Annex: mathematical skills, Topics (page 3; PDF page 3)"
NUMBER_REPRESENTATIONS = dfe("Number representations and bases", ANNEX_TOPICS)
BOOLEAN_ALGEBRA = dfe("Boolean algebra", ANNEX_TOPICS)
FOLLOWING_ALGORITHMS = dfe(
    "following and writing algorithms",
    "Subject content, Knowledge and understanding, paragraph 4 (page 2; PDF page 2)")
FUNDAMENTALS_OF_PROGRAMMING = dfe(
    "fundamentals of programming",
    "Subject content, Knowledge and understanding, paragraph 4 (PDF page 1)")
DATA_STRUCTURES = dfe(
    "the concept of data type, including primitive data types and complex data structures",
    "Subject content, Knowledge and understanding, paragraph 4 (PDF page 1)")
SYSTEMS_SOFTWARE = dfe(
    "the need for and functions of systems software",
    "Subject content, Knowledge and understanding, paragraph 4 (page 2; PDF page 2)")
DATABASES = dfe(
    "the use of databases to store, retrieve and manipulate data, including database "
    "programming and producing a data model",
    "Subject content, Knowledge and understanding, paragraph 5 (page 2; PDF page 2)")
