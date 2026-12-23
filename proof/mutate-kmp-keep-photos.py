"""Undo each fix in turn and check that its test goes red. Scratch file of this worktree, never committed."""
import pathlib
import re
import subprocess

root = pathlib.Path.cwd()
cases = [
    ('lock() clears the chosen photos again', 'app/index.tsx',
     "setViewUri(null);\n    vaultRef.current?.lock();", "setViewUri(null); setPicked([]); setReplacement(null);\n    vaultRef.current?.lock();"),
    ('unlock no longer brings them back', 'app/index.tsx', "    void bringBack();\n", ""),
    ('a pick is not sealed before the next step', 'app/index.tsx',
     "await keep({ folder: draftNow().folder, photos: got, unread: missed });", "void keep({ folder: draftNow().folder, photos: got, unread: missed });"),
    ('save after a lock leaves the Add screen filled', 'app/index.tsx', "resume.current = 'folder'; return;", "return;"),
    ('rows written unsealed', 'src/core/pending.ts',
     "i => seal(utf8(JSON.stringify(i ? photos[i - 1] : { folder, unread })), key, PURPOSE, this.random)",
     "i => JSON.stringify(i ? photos[i - 1] : { folder, unread })"),
    ('a failed read counts as nothing waiting', 'src/core/pending.ts', "sealed = await rows.read();", "sealed = await rows.read().catch(() => [] as string[]);"),
    ('rows that will not open are not reported', 'src/core/pending.ts', "catch { if (await rows.tellOnce()) lost = true; }", "catch {}"),
    ('rows that will not open are reported on every unlock', 'src/core/pending.ts', "catch { if (await rows.tellOnce()) lost = true; }", "catch { lost = true; }"),
    ('erase does not wait for queued holds', 'src/native/storage.ts', "appLock.erase(code, () => held.inTurn(async () => {", "appLock.erase(code, (async () => {"),
    ('the picking mark is not read', 'src/core/pending.ts', "held: Held | null = null, lost = marked;", "held: Held | null = null, lost = false;"),
    ('a drop does not wait its turn', 'src/core/pending.ts',
     "drop(): Promise<void> { return this.inTurn(async () => (await this.rows()).clear()); }",
     "async drop(): Promise<void> { await (await this.rows()).clear(); }"),
    ('save leaves the waiting rows', 'src/native/storage.ts', "if (dropHeld) await tx.runAsync('DELETE FROM held');", ""),
    ('addMany does not ask for the drop', 'src/core/vault.ts', "}, dropHeld); return ids;", "}); return ids;"),
    ('erase leaves the waiting rows', 'src/native/storage.ts', "DELETE FROM orphaned; DELETE FROM held;", "DELETE FROM orphaned;"),
    ('an unreadable photo is skipped without a word', 'src/core/camera.ts',
     "catch (e) { unread.push({ n: i + 1, name: a.fileName ?? null, tooLarge: (e as Error).message === 'FILE_TOO_LARGE' }); }", "catch {}"),
]
for label, file, old, new in cases:
    path = root / file
    original = path.read_text()
    if original.count(old) != 1:
        print(f'BAD MUTATION {label}: found {original.count(old)}')
        continue
    path.write_text(original.replace(old, new))
    try:
        out = subprocess.run(['npx', 'tsx', '--test', '--test-reporter=tap', 'tests/held-photos.test.ts'], cwd=root,
                             capture_output=True, text=True, timeout=300).stdout
    finally:
        path.write_text(original)
    red = re.findall(r'^not ok \d+ - (.*)$', out, re.M)
    print(f'{"RED" if red else "GREEN"} | {label} | {"; ".join(r[:90] for r in red[:2])}')
