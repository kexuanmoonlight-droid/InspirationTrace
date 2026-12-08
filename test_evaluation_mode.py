import unittest
from evaluation_mode import validate_evaluation
from server import valid_outline
from copy import deepcopy

def example():
    return {"action":"turn","response":{
        "message":"A response","updated":True,"change_summary":"New outline",
        "outline":{"title":"A","sections":[{"heading":"Opening","text":"One exact phrase appears."}]},
        "generation":{"method":"manual","tool":"Researcher","context_note":"Author seed","supplied_references":[]},
        "records":[{"id":"work-1","title":"Synthetic test fixture","url":"https://example.org/book",
                    "source":"Synthetic fixture","comparison":"Synthetic comparison, not evidence.",
                    "review_basis":"Unit test only","sectionIndex":0,"highlightText":"exact phrase"}]}}

class EvaluationTests(unittest.TestCase):
    def validate(self,x):return validate_evaluation(x,valid_outline)
    def test_valid_linked_response(self):
        r=self.validate(example())
        self.assertTrue(r["updated"])
        self.assertEqual(r["records"][0]["highlightText"],"exact phrase")
        self.assertEqual(r["records"][0]["kind"],"manually_curated")
        self.assertFalse(r["records"][0]["reviewed"])
    def test_invalid_anchor(self):
        x=example();x["response"]["records"][0]["highlightText"]="absent"
        with self.assertRaises(ValueError):self.validate(x)
    def test_duplicate_id(self):
        x=example();x["response"]["records"]*=2
        with self.assertRaises(ValueError):self.validate(x)
    def test_unsafe_url(self):
        x=example();x["response"]["records"][0]["url"]="javascript:alert(1)"
        with self.assertRaises(ValueError):self.validate(x)
    def test_no_evidence(self):
        x=example();x["response"]["records"]=[]
        self.assertEqual(self.validate(x)["records"],[])
    def test_discussion_only(self):
        x=example();x["response"].update(updated=False,outline=None,records=[])
        self.assertFalse(self.validate(x)["updated"])
    def test_discussion_cannot_replace_evidence(self):
        x=example();x["response"].update(updated=False,outline=None)
        with self.assertRaises(ValueError):self.validate(x)
    def test_generation_method_required(self):
        x=example();x["response"]["generation"]["method"]="automatic"
        with self.assertRaises(ValueError):self.validate(x)
    def test_attach_to_active_outline(self):
        x=example();r=self.validate({"action":"evidence","currentOutline":x["response"]["outline"],"response":{"records":x["response"]["records"]}})
        self.assertEqual(len(r["records"]),1)
    def test_reject_stale_evidence(self):
        x=example()
        with self.assertRaises(ValueError):
            self.validate({"action":"evidence","currentOutline":{"title":"B","sections":[{"heading":"New","text":"Different story"}]},"response":{"records":x["response"]["records"]}})
    def test_reject_overlapping_anchors(self):
        x=example();y=deepcopy(x["response"]["records"][0]);y.update(id="work-2",highlightText="phrase appears")
        x["response"]["records"].append(y)
        with self.assertRaises(ValueError):self.validate(x)

if __name__=="__main__":unittest.main()
