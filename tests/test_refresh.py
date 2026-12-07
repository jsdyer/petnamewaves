from pathlib import Path
import sys,unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from refresh import current
class Refresh(unittest.TestCase):
    def test_import_preserves_city_positions_for_ties_and_new_names(self):
        body=b'Year,ANIMAL_TYPE,ANIMAL_NAME,AnimalCnt,Rank\n2020,CAT,New cat,4,1\n2020,CAT,Other,4,2\n2020,DOG,New dog,2,1\n'
        self.assertEqual(current(body)['2020-cat'][1],['OTHER',4,2])
        for invalid in [body.replace(b',2\n',b',4\n'),body.split(b'2020,DOG')[0],body.split(b'2020,CAT')[0]]:
            with self.assertRaises(ValueError):current(invalid)
