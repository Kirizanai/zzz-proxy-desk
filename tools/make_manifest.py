"""Git blob SHAs of the bundled data, so the in-app updater only downloads what really changed."""
import hashlib, json, os, sys
root = sys.argv[1]  # app/data
names_dir = sys.argv[2] if len(sys.argv) > 2 else None
def blob(b): return hashlib.sha1(b'blob %d\0' % len(b) + b).hexdigest()
files = {}
base = os.path.join(root, 'assets', 'data')
for dp, _, fs in os.walk(base):
    for f in fs:
        p = os.path.join(dp, f)
        rel = os.path.relpath(p, root).replace(os.sep, '/')
        files[rel] = blob(open(p, 'rb').read())
if names_dir:
    for f in ['locs.json', 'equipments.json', 'avatars.json', 'weapons.json']:
        files[f'names:store/zzz/{f}'] = blob(open(os.path.join(names_dir, f), 'rb').read())
json.dump({'generated': 'build', 'files': files}, open(os.path.join(root, 'manifest.json'), 'w'))
print(len(files), 'entries')
