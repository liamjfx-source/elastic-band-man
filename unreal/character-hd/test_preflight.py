"""Synthetic file-format fixtures only, no Unreal or private ZIP needed."""
from pathlib import Path
import struct
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

from import_tanglewraith import FBX_MAGIC, PNG_MAGIC, digest, stage


def fixture(path, extra=None):
    with ZipFile(path,'w') as z:
        for name in ('Meshy_Mesh.fbx','Walking.fbx','Running.fbx'):
            z.writestr('Meshy/'+name,FBX_MAGIC+struct.pack('<I',7400))
        for name,side in zip(('Base.png','normal.png','roughness.png','metallic.png'),(8192,4096,4096,4096)):
            z.writestr(name,PNG_MAGIC+b'\0\0\0\rIHDR'+struct.pack('>II',side,side)+b'\x08\x02\0')
        if extra:z.writestr(extra,b'no')


class Check(unittest.TestCase):
    def test_extract_and_hash(self):
        with TemporaryDirectory() as d:
            p=Path(d)/'source.zip'
            out=Path(d)/'out'
            fixture(p)
            with self.assertRaisesRegex(ValueError,'SHA-256'):
                stage(p,out)
            self.assertFalse(out.exists())
            report=stage(p,out,digest(p))
            self.assertEqual(len(report['members']),7)
            self.assertEqual(report['members']['run']['sha256'],digest(out/'run.fbx'))
            with self.assertRaisesRegex(ValueError,'overwrite|replace'):
                stage(p,out,digest(p))

    def test_unsafe_and_unknown_entries(self):
        for path,msg in (('../escape','Unsafe'),('/abs','Unsafe'),
                         ('drive:C','Unsafe'),('stray.bin','Unexpected')):
            with self.subTest(path=path),TemporaryDirectory() as d:
                p=Path(d)/'source.zip'
                out=Path(d)/'out'
                fixture(p,path)
                with self.assertRaisesRegex(ValueError,msg):
                    stage(p,out,digest(p))
                self.assertFalse(out.exists())


if __name__=='__main__':
    unittest.main()
