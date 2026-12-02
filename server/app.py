"""原型协作台 · 协作服务：账号、共享画布、版本留痕、项目管理、在线与跟随、Claude 代理、系统版本登记。

留痕规则：每次修改都是一条记录，能回溯、能撤回。外部 AI（Claude Code、Codex 等）调接口时带请求头 X-Backclip-Agent: <工具名>，
它做的修改会标「经 AI」。每次部署由 deploy.sh 写 server/RELEASE.json，服务启动时登记成一条「系统版本」。

只用 Python 标准库 + SQLite + anthropic SDK。数据都在 DATA_DIR（容器里挂成卷）。
密钥只从环境变量 ANTHROPIC_API_KEY 读（docker compose 的 .env），不进镜像、不进仓库。
"""
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import sys
import threading
import time
import gzip
import zlib
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, parse_qs

HERE = Path(__file__).resolve().parent
DATA = Path(os.environ.get('DATA_DIR', HERE.parent / 'data'))
DATA.mkdir(parents=True, exist_ok=True)
DB = DATA / 'backclip.db'
INDEX = Path(os.environ.get('INDEX_HTML', HERE.parent / 'index.html'))
DEMO_PKG = HERE / 'demo' / 'PISEN_Next_MVP.json'   # 示例产品：新库第一次启动时 1 号产品就是它
PORT = int(os.environ.get('PORT', '8080'))
# 挂在反向代理的子路径下时设 BASE_PATH=/backclip：页面里的地址、跳转和 Cookie 都带这个前缀；带不带前缀的请求都认
BASE = '/' + os.environ.get('BASE_PATH', '').strip('/') if os.environ.get('BASE_PATH', '').strip('/') else ''
COOKIE = 'bc_session'
PCOOKIE = 'bc_product'   # 上次打开的产品，下次直接进它
CK_PATH = BASE + '/' if BASE else '/'
SESSION_DAYS = 30

sys.path.insert(0, str(HERE.parent))
try:
    import ai_proxy  # 复用画布 AI 的三个接口（节点 / 界面 / 局部改）
except Exception as e:  # 没装 anthropic 时，协作功能照常可用
    ai_proxy = None
    print('AI 代理没加载：', e, flush=True)

ACCOUNTS = [  # 初始账号：登录名、显示名、角色。第一次启动随机生成密码，写在 DATA_DIR/initial_passwords.txt，首次登录必须改
    ('admin', '管理员', 'admin'),
    ('demo', '演示成员', 'member'),
]
lock = threading.Lock()
presence = {}  # user_id -> {name, tab, scene, follow, at}
REQ = threading.local()  # 这一次请求是不是外部 AI 发的（X-Backclip-Agent）
TZ8 = 8 * 3600           # 版本号一律用北京时间


def bj(t=None, fmt='%Y%m%d-%H%M'):
    return time.strftime(fmt, time.gmtime((time.time() if t is None else t) + TZ8))


def agent():
    return getattr(REQ, 'agent', '') or None


def cur_pid():
    """这一次请求操作的是哪个产品（请求头 X-Backclip-Product，页面上是 ?p=）。老数据和不带产品的请求都算 1 号产品「磁吸背夹 3.0」。"""
    return getattr(REQ, 'pid', 1) or 1


def clean_agent(v):
    return ''.join(ch for ch in str(v or '') if ch.isprintable() and ch not in '<>"\'').strip()[:40]


def load_release():
    """deploy.sh 写的 server/RELEASE.json：系统版本号、git 提交、分支、谁部署、经哪个 AI、改了什么。本机开发时没有这个文件。"""
    try:
        r = json.loads((HERE / 'RELEASE.json').read_text(encoding='utf-8'))
        return r if isinstance(r, dict) and r.get('version') else {}
    except Exception:
        return {}


REL = load_release()


# ---------------- 数据库 ----------------
def db():
    c = sqlite3.connect(DB, timeout=10)
    c.row_factory = sqlite3.Row
    return c


def hash_pw(pw, salt=None):
    salt = salt or secrets.token_hex(16)
    h = hashlib.scrypt(pw.encode('utf-8'), salt=bytes.fromhex(salt), n=2 ** 14, r=8, p=1).hex()
    return h, salt


def init():
    with lock, db() as c:
        c.executescript('''
        create table if not exists users(id integer primary key, username text unique, name text, role text,
          pw_hash text, salt text, must_change integer default 1, created real);
        create table if not exists sessions(token text primary key, user_id integer, created real, last real);
        create table if not exists revisions(id integer primary key, author_id integer, created real, updated real,
          kind text, message text, summary text, data blob);
        create table if not exists tasks(id integer primary key, title text, status text, assignee_id integer,
          due text, node_id text, note text, created_by integer, created real, updated real);
        create table if not exists activity(id integer primary key, user_id integer, created real, kind text, text text);
        create table if not exists project(k text primary key, v text);
        create table if not exists task_events(id integer primary key, task_id integer, user_id integer, created real, kind text, text text, data text);
        create table if not exists contexts(id integer primary key, user_id integer, author_id integer, created real, days integer, source text, data text);
        create table if not exists releases(id integer primary key, version text unique, commit_id text, branch text, built real, deployed real,
          by_name text, agent text, changes text);
        create table if not exists products(id integer primary key, name text, kind text default 'generic', created real, created_by integer,
          archived integer default 0, source text);
        create table if not exists tokens(id integer primary key, user_id integer, name text, hash text unique, created real, last real, revoked real);
        create table if not exists showcases(id text primary key, pid integer, name text, status text default 'draft', cfg text, pub text,
          ver integer default 0, pub_at real, created_by integer, created real, updated real, updated_by integer, scans integer default 0);
        create table if not exists showcase_days(sid text, day text, n integer default 0, primary key(sid, day));
        ''')
        # 多产品（11-15）：画布修订、任务、动态、上下文各加一个 pid 列，老数据默认都是 1 号产品「磁吸背夹 3.0」
        for tb in ('revisions', 'tasks', 'activity', 'contexts'):
            try:
                c.execute(f'alter table {tb} add column pid integer default 1')
            except sqlite3.OperationalError:
                pass
        c.executescript('''
        create index if not exists ix_revisions_pid on revisions(pid, id);
        create index if not exists ix_tasks_pid on tasks(pid, id);
        create index if not exists ix_activity_pid on activity(pid, id);
        ''')
        if not c.execute('select 1 from products where id=1').fetchone():
            row = c.execute("select v from project where k='name'").fetchone()
            c.execute("insert into products(id,name,kind,created,archived,source) values(1,?,'pisen-mvp',?,0,?)",
                      ((row['v'] if row and row['v'] else 'PISEN Next MVP'), time.time(), json.dumps({'type': 'demo'})))
        # 只加列、不重建表：服务器上的库里已有数据，容器每次部署都会再跑一遍 init()
        for col in ('start text', "priority text default 'P1'", 'accept_by integer', 'deleted_at real', 'rework integer default 0', 'done_at real'):
            try:
                c.execute(f'alter table tasks add column {col}')
            except sqlite3.OperationalError:
                pass
        for tb, col in (('revisions', 'agent text'), ('revisions', 'version text'), ('activity', 'agent text'), ('task_events', 'agent text'),
                        ('users', 'disabled integer default 0')):
            try:
                c.execute(f'alter table {tb} add column {col}')
            except sqlite3.OperationalError:
                pass
        register_release(c)
        if not c.execute('select count(*) from users').fetchone()[0]:
            lines = ['# 初始密码（首次登录后必须修改；看完可删除本文件）']
            for u, n, r in ACCOUNTS:
                pw = secrets.token_urlsafe(8)
                h, s = hash_pw(pw)
                c.execute('insert into users(username,name,role,pw_hash,salt,must_change,created) values(?,?,?,?,?,1,?)', (u, n, r, h, s, time.time()))
                lines.append(f'{n}（{u}）：{pw}')
            f = DATA / 'initial_passwords.txt'
            f.write_text('\n'.join(lines) + '\n', encoding='utf-8')
            os.chmod(f, 0o600)
            print(f'已创建 {len(ACCOUNTS)} 个账号，初始密码写在 {f}（权限 600）', flush=True)
        if not c.execute('select 1 from revisions where pid=1').fetchone() and DEMO_PKG.exists():   # 1 号产品的画布：示例 PISEN Next MVP
            pkg = parse_package(json.loads(DEMO_PKG.read_text(encoding='utf-8')))
            canvas, now = instantiate(pkg, 'PISEN Next MVP'), time.time()
            uid = c.execute('select id from users order by id limit 1').fetchone()[0]
            c.execute('insert into revisions(author_id,created,updated,kind,message,summary,data,agent,pid) values(?,?,?,?,?,?,?,?,1)',
                      (uid, now, now, 'import', '示例产品：PISEN Next MVP', f"{len(canvas['items'])} 张卡片", pack_data(canvas), None))
            pset(c, 'name', 'PISEN Next MVP', 1)
            pset(c, 'goal', str((pkg.get('project') or {}).get('goal') or '')[:200], 1)


def clean_name(v):
    v = ''.join(ch for ch in str(v or '') if ch.isprintable() and ch not in '<>"\'&').strip()
    return v[:20]


def admin_users(c):
    """后台账号列表：角色、状态、最近登录、在线会话数、手上没验收的任务数。"""
    now = time.time()
    rows = c.execute('''select u.id,u.username,u.name,u.role,u.must_change,ifnull(u.disabled,0) as disabled,u.created,
        (select max(created) from activity a where a.user_id=u.id and a.kind='login') as last_login,
        (select max(last) from sessions s where s.user_id=u.id) as last_seen,
        (select count(*) from sessions s where s.user_id=u.id and s.created>?) as sessions,
        (select count(*) from tasks t where t.assignee_id=u.id and t.deleted_at is null and t.status<>'done') as open_tasks
        from users u order by u.id''', (now - SESSION_DAYS * 86400,)).fetchall()
    return [dict(r) for r in rows]


def log(c, uid, kind, text, pid=None):
    c.execute('insert into activity(user_id,created,kind,text,agent,pid) values(?,?,?,?,?,?)', (uid, time.time(), kind, text, agent(), pid or cur_pid()))


def register_release(c):
    """容器每次启动跑一次：新的系统版本记一条「升级」，换回旧版本记一条「回滚」，同一版本重启不重复记。"""
    if not REL:
        return
    v = REL['version']
    known = c.execute('select 1 from releases where version=?', (v,)).fetchone()
    changes = [str(x)[:200] for x in (REL.get('changes') or [])][:30]
    if not known:
        c.execute('insert into releases(version,commit_id,branch,built,deployed,by_name,agent,changes) values(?,?,?,?,?,?,?,?)',
                  (v, REL.get('commit'), REL.get('branch'), REL.get('built'), time.time(), REL.get('by'), REL.get('agent') or None,
                   json.dumps(changes, ensure_ascii=False)))
    run = c.execute("select v from project where k='running_version'").fetchone()
    if run and run['v'] == v:
        return
    c.execute("insert into project(k,v) values('running_version',?) on conflict(k) do update set v=excluded.v", (v,))
    text = ('系统回滚到 ' if known else '系统升级到 ') + f"{v}（{REL.get('commit') or '?'}）" + (f'：{changes[0]}' if changes else '')
    c.execute('insert into activity(user_id,created,kind,text,agent) values(?,?,?,?,?)', (None, time.time(), 'system', text, REL.get('agent') or None))


def major_version(c, base):
    """大版本号 = V + 主版本号 + 北京时间日期-时分，如 V3.0-20261111-1530；同一分钟存两次加 -2。"""
    v0 = f'V{base}-{bj()}'
    v, n = v0, 1
    while c.execute('select 1 from revisions where version=?', (v,)).fetchone():
        n += 1
        v = f'{v0}-{n}'
    return v


def head(c, pid=None):
    return c.execute('select * from revisions where pid=? order by id desc limit 1', (pid or cur_pid(),)).fetchone()


def prev_rev(c, rid, pid=None, cols='data'):
    """同一个产品里，rid 之前的那一条修订。"""
    return c.execute(f'select {cols} from revisions where id<? and pid=? order by id desc limit 1', (rid, pid or cur_pid())).fetchone()


def unpack(row):
    return json.loads(zlib.decompress(row['data']).decode('utf-8')) if row else None


def pack_data(d):
    return zlib.compress(json.dumps(d, ensure_ascii=False, separators=(',', ':')).encode('utf-8'))


# ---------------- 画布：合并与变更摘要 ----------------
def _map(lst):
    return {x.get('id'): x for x in (lst or []) if isinstance(x, dict) and x.get('id')}


def _strip_pos(x):
    return {k: v for k, v in x.items() if k not in ('x', 'y', 'placed')}


def merge(base, mine, theirs):
    """三方合并，按卡片 / 连线的 id：我改过的用我的，没改过的用别人的最新版。"""
    out = {}
    for key in ('items', 'links'):
        b, m, t = _map(base.get(key)), _map(mine.get(key)), _map(theirs.get(key))
        ids = list(t) + [i for i in m if i not in t]
        res = []
        for i in ids:
            mine_changed = (m.get(i) != b.get(i))
            v = m.get(i) if mine_changed else t.get(i)
            if v is not None:
                res.append(v)
        out[key] = res
    out['seed'] = max(int(mine.get('seed') or 0), int(theirs.get('seed') or 0))   # 并到了第几版原型基线，取大的
    return out


def summarize(old, new):
    o, n = _map((old or {}).get('items')), _map((new or {}).get('items'))
    title = lambda x: (x.get('title') or x.get('text') or x.get('tpl') or x.get('id') or '')[:14]
    add = [title(n[i]) for i in n if i not in o]
    rem = [title(o[i]) for i in o if i not in n]
    chg = [title(n[i]) for i in n if i in o and _strip_pos(n[i]) != _strip_pos(o[i])]
    mov = [i for i in n if i in o and n[i] != o[i] and _strip_pos(n[i]) == _strip_pos(o[i])]
    lo, ln = _map((old or {}).get('links')), _map((new or {}).get('links'))
    lk = sum(1 for i in ln if i not in lo) + sum(1 for i in lo if i not in ln) + sum(1 for i in ln if i in lo and ln[i] != lo[i])
    parts = []
    if add: parts.append('新增 ' + '、'.join(add[:3]) + (f' 等 {len(add)} 张' if len(add) > 3 else ''))
    if chg: parts.append('修改 ' + '、'.join(chg[:3]) + (f' 等 {len(chg)} 张' if len(chg) > 3 else ''))
    if rem: parts.append('删除 ' + '、'.join(rem[:3]) + (f' 等 {len(rem)} 张' if len(rem) > 3 else ''))
    if lk: parts.append(f'连线变动 {lk} 条')
    if mov: parts.append(f'移动 {len(mov)} 张')
    return '；'.join(parts) or '没有变化'


GROUP_GAP = 90  # 秒：同一个人间隔不到 90 秒的连续保存，在历史里合成一条


def _ag(r):
    return (r['agent'] if 'agent' in r.keys() else None) or None


def _same_group(a, b):
    """同一个人一段时间内的连续自动保存合成一条展示；人手改的和 AI 改的不合在一起，留痕才分得清。"""
    return (a['author_id'] == b['author_id'] and a['kind'] in ('auto', 'merge') and b['kind'] in ('auto', 'merge')
            and abs(a['created'] - b['created']) < GROUP_GAP and _ag(a) == _ag(b))


def group_start(c, rid):
    """返回 rid 所在这一组连续保存之前的那条修订（用来算这一组一共改了什么）。"""
    cur = c.execute('select id,author_id,created,kind,agent,pid from revisions where id=?', (rid,)).fetchone()
    while cur:
        prev = prev_rev(c, cur['id'], cur['pid'], 'id,author_id,created,kind,agent,pid')
        if not prev or not _same_group(prev, cur):
            return c.execute('select * from revisions where id=?', (prev['id'],)).fetchone() if prev else None
        cur = prev
    return None


def history(lim):
    with db() as c:
        rows = c.execute('select r.id,r.author_id,r.created,r.kind,r.message,r.summary,r.version,r.agent,u.name as author from revisions r left join users u on u.id=r.author_id where r.pid=? order by r.id desc limit ?', (cur_pid(), lim * 8)).fetchall()
        out, i = [], 0
        while i < len(rows) and len(out) < lim:
            r, grp = rows[i], [rows[i]]
            while r['kind'] in ('auto', 'merge') and i + len(grp) < len(rows) and _same_group(rows[i + len(grp)], grp[-1]):
                grp.append(rows[i + len(grp)])
            e = dict(r)
            e.update(count=len(grp), first=grp[-1]['id'], updated=r['created'], created=grp[-1]['created'],
                     agent=next((x['agent'] for x in grp if x['agent']), None))
            if len(grp) > 1:
                before = prev_rev(c, grp[-1]['id'])
                tail = c.execute('select data from revisions where id=?', (r['id'],)).fetchone()
                e['summary'] = summarize(unpack(before) if before else None, unpack(tail)) + f'（{len(grp)} 次保存）'
            out.append(e)
            i += len(grp)
    return out


def prune(days=7):
    """7 天前的连续自动保存只留每组最后一条，库不会无限长。"""
    cut = time.time() - days * 86400
    with lock, db() as c:
        dead = []
        for (pid,) in c.execute('select distinct pid from revisions').fetchall():   # 每个产品各自一条时间线
            rows = c.execute('select id,author_id,created,kind,agent from revisions where created<? and pid=? order by id', (cut, pid)).fetchall()
            dead += [a['id'] for a, b in zip(rows, rows[1:]) if a['kind'] == 'auto' and _same_group(a, b)]
        c.executemany('delete from revisions where id=?', [(x,) for x in dead])
    if dead:
        print(f'清理了 {len(dead)} 条 7 天前的中间保存', flush=True)


# ---------------- 项目管理：任务流转、验收、项目周期 ----------------
STATUS = {'todo': '待办', 'doing': '进行中', 'review': '待验收', 'done': '已验收'}
PRI = ('P0', 'P1', 'P2')
TASK_COLS = 'id,title,status,assignee_id,due,start,priority,node_id,note,created_by,accept_by,rework,created,updated,done_at'


def task_rows(c, tid=None):
    sql = (f'select {", ".join("t." + k for k in TASK_COLS.split(","))}, a.name as assignee, cb.name as creator, ac.name as acceptor '
           'from tasks t left join users a on a.id=t.assignee_id left join users cb on cb.id=t.created_by left join users ac on ac.id=t.accept_by '
           'where t.deleted_at is null and t.pid=?' + (' and t.id=?' if tid else '') + ' order by t.id')
    return [dict(r) for r in c.execute(sql, (cur_pid(), tid) if tid else (cur_pid(),))]


def can_accept(me, t):
    """谁能验收：管理员、指定的验收人；没指定验收人时，由建任务的人验收。负责人不能自己验收自己。"""
    if me['role'] == 'admin':
        return True
    if t['accept_by']:
        return me['id'] == t['accept_by']
    return me['id'] == t['created_by'] and me['id'] != t['assignee_id']


def tlog(c, tid, uid, kind, text, data=None):
    c.execute('insert into task_events(task_id,user_id,created,kind,text,data,agent) values(?,?,?,?,?,?,?)',
              (tid, uid, time.time(), kind, text, json.dumps(data, ensure_ascii=False) if data else None, agent()))


def uname(c, uid):
    r = c.execute('select name from users where id=?', (uid,)).fetchone() if uid else None
    return r['name'] if r else '未分配'


def pk(pid, k):
    """项目设置（project 表的键值）按产品分开：1 号产品沿用原来的键，其它产品加前缀 p{id}:，老版本回滚时 1 号产品的数据照样能读。"""
    return k if pid == 1 else f'p{pid}:{k}'


def pget(c, k, pid=None):
    r = c.execute('select v from project where k=?', (pk(pid or cur_pid(), k),)).fetchone()
    return r['v'] if r else None


def pset(c, k, v, pid=None):
    c.execute('insert into project(k,v) values(?,?) on conflict(k) do update set v=excluded.v', (pk(pid or cur_pid(), k), v))


def product_row(c, pid=None):
    return c.execute('select * from products where id=?', (pid or cur_pid(),)).fetchone()


def project_info(c, pid=None):
    pid = pid or cur_pid()
    pr = product_row(c, pid)
    kv = {k: pget(c, k, pid) for k in ('name', 'start', 'end', 'goal')}
    return {'name': kv['name'] or (pr['name'] if pr else '未命名产品'), 'start': kv['start'] or '', 'end': kv['end'] or '',
            'goal': kv['goal'] or '', 'pid': pid, 'kind': (pr['kind'] if pr else 'generic') or 'generic'}


# ---------------- 版本：单独撤回某个人的一次修改 ----------------
def diff_items(old, new):
    """按 id 列出新增 / 修改 / 删除的卡片（带标题），回放和撤回都用它。"""
    o, n = _map((old or {}).get('items')), _map((new or {}).get('items'))
    title = lambda x: (x.get('title') or x.get('text') or x.get('tpl') or x.get('id') or '')[:24]
    pick = lambda d, ids: [{'id': i, 'title': title(d[i])} for i in ids]
    return {'add': pick(n, [i for i in n if i not in o]),
            'chg': pick(n, [i for i in n if i in o and _strip_pos(n[i]) != _strip_pos(o[i])]),
            'mov': pick(n, [i for i in n if i in o and n[i] != o[i] and _strip_pos(n[i]) == _strip_pos(o[i])]),
            'del': pick(o, [i for i in o if i not in n])}


def revert_range(c, first, last):
    """把 first..last（同一个人连续的几次保存）改的东西反着做一遍，叠到当前最新版上。
    某张卡如果之后又被别人改过，就不动它，记进 skipped，免得把别人的工作撤掉。"""
    revs = c.execute('select * from revisions where id between ? and ? and pid=? order by id desc', (first, last, cur_pid())).fetchall()
    if not revs:
        return None
    author = revs[0]['author_id']
    cur = unpack(head(c))
    cur = {k: _map(cur.get(k)) for k in ('items', 'links')}
    order = {k: list(cur[k]) for k in cur}
    skipped, undone = [], 0
    for r in revs:
        if r['author_id'] != author:
            continue
        prev = prev_rev(c, r['id'])
        before, after = (unpack(prev) if prev else {'items': [], 'links': []}), unpack(r)
        for k in ('items', 'links'):
            b, a = _map(before.get(k)), _map(after.get(k))
            for i in set(b) | set(a):
                if b.get(i) == a.get(i):
                    continue
                if cur[k].get(i) != a.get(i):          # 之后又被改过：冲突，跳过
                    if k == 'items':
                        x = cur[k].get(i) or a.get(i) or b.get(i) or {}
                        skipped.append((x.get('title') or x.get('text') or i)[:24])
                    continue
                undone += 1
                if b.get(i) is None:
                    cur[k].pop(i, None)
                else:
                    cur[k][i] = b[i]
                    if i not in order[k]:
                        order[k].append(i)
    data = {k: [cur[k][i] for i in order[k] if i in cur[k]] for k in ('items', 'links')}
    return {'author': author, 'data': data, 'skipped': sorted(set(skipped)), 'undone': undone}


# ---------------- 回放与上下文沉淀 ----------------
def replay_steps(c, uid=None, days=7, limit=400):
    """某个人（或所有人）最近 days 天做过的事，按时间排：画布修改（带改了哪些卡）、任务流转、版本、AI。"""
    since = time.time() - days * 86400
    steps = []
    pid = cur_pid()
    rows = c.execute('select id,author_id,created,kind,message,summary,version,agent from revisions where created>=? and pid=? order by id', (since, pid)).fetchall()
    groups, g = [], []
    for r in rows:
        if g and not (_same_group(g[-1], r)):
            groups.append(g); g = []
        g.append(r)
    if g:
        groups.append(g)
    names = {r['id']: r['name'] for r in c.execute('select id,name from users')}
    for g in groups:
        a, z = g[0], g[-1]
        if uid and a['author_id'] != uid:
            continue
        before = prev_rev(c, a['id'], pid)
        tail = c.execute('select data from revisions where id=?', (z['id'],)).fetchone()
        d = diff_items(unpack(before) if before else None, unpack(tail))
        kind = {'named': 'major', 'personal': 'personal', 'restore': 'restore', 'revert': 'revert', 'baseline': 'baseline'}.get(z['kind'], 'canvas')
        text = (f'存了大版本 {z["version"] or ""}「{z["message"]}」'.replace('  ', ' ') if kind == 'major' else f'存了个人版本「{z["message"]}」' if kind == 'personal'
                else (z['message'] or '') + ('：' + z['summary'] if kind == 'baseline' and z['summary'] else '') if kind == 'baseline'
                else z['message'] or z['summary'] if kind in ('restore', 'revert') else summarize(unpack(before) if before else None, unpack(tail)))
        steps.append({'t': z['created'], 'kind': kind, 'user_id': a['author_id'], 'user': names.get(a['author_id'], ''), 'text': text,
                      'rev': [a['id'], z['id']], 'count': len(g), 'detail': d, 'agent': next((x['agent'] for x in g if x['agent']), None)})
    q = 'select e.*, t.title from task_events e join tasks t on t.id=e.task_id where e.created>=? and t.pid=?' + (' and e.user_id=?' if uid else '')
    for e in c.execute(q, (since, pid, uid) if uid else (since, pid)):
        steps.append({'t': e['created'], 'kind': 'task', 'sub': e['kind'], 'user_id': e['user_id'], 'user': names.get(e['user_id'], ''),
                      'text': f"#{e['task_id']}「{(e['title'] or '')[:24]}」{e['text']}", 'task_id': e['task_id'], 'task': e['title'], 'agent': e['agent']})
    q = "select * from activity where kind='ai' and created>=? and pid=?" + (' and user_id=?' if uid else '')
    for e in c.execute(q, (since, pid, uid) if uid else (since, pid)):
        steps.append({'t': e['created'], 'kind': 'ai', 'user_id': e['user_id'], 'user': names.get(e['user_id'], ''), 'text': e['text'], 'agent': e['agent']})
    if not uid:  # 系统升级 / 回滚只出现在「所有人」的回放里
        for e in c.execute("select * from activity where kind='system' and created>=?", (since,)):
            steps.append({'t': e['created'], 'kind': 'system', 'user_id': None, 'user': '系统', 'text': e['text'], 'agent': e['agent']})
    steps.sort(key=lambda s: s['t'])
    return steps[-limit:]


def step_line(s):
    when = time.strftime('%m-%d %H:%M', time.localtime(s['t']))
    extra = ''
    if s.get('detail'):
        d = s['detail']
        bits = [f'{k}:' + '、'.join(x['title'] for x in d[k][:6]) for k in ('add', 'chg', 'del') if d[k]]
        extra = '（' + '；'.join(bits) + '）' if bits else ''
    via = f"（经 AI · {s['agent']}）" if s.get('agent') else ''
    return f"{when} {s['user']}{via} {s['text']}{extra}"


CTX_SCHEMA = {
    'type': 'object',
    'properties': {k: {'type': 'array', 'items': {'type': 'string'}} for k in ('done', 'doing', 'decisions', 'risks', 'next')} | {'summary': {'type': 'string'}},
    'required': ['summary', 'done', 'doing', 'decisions', 'risks', 'next'], 'additionalProperties': False,
}
PM_SYSTEM = ('你是项目组的项目助理。\n'
             '只根据给你的项目数据回答，数据里没有的就说不知道，不编造日期、进度或结论。中文，平实、具体、短句，能列点就列点；'
             '提到任务时带上编号（#12）和负责人。')


def pm_system(c):
    """项目助手的系统提示：按产品名、目标和账号名单现写。"""
    pj = project_info(c)
    names = '、'.join(r['name'] for r in c.execute('select name from users where ifnull(disabled,0)=0 order by id'))
    return (f"你是「{pj['name']}」项目组的项目助理。" + (f"项目目标：{pj['goal']}。" if pj['goal'] else '') + f'团队成员：{names}。\n'
            + PM_SYSTEM.split('\n', 1)[1])


def node_system(c):
    """新产品的画布「✦ AI 生成」：不带磁吸背夹的固定口径，改用这个产品自己的名字、中心卡和项目目标。"""
    pj = project_info(c)
    h = head(c)
    root = next((x for x in (unpack(h) or {}).get('items', []) if x.get('type') == 'root'), None) if h else None
    about = ((root or {}).get('sub') or '').strip()
    return (f"你在帮一个产品团队往「产品框架画布」上加卡片。产品是「{pj['name']}」" + (f"：{about}" if about else '') + '。'
            + (f"项目目标：{pj['goal']}。" if pj['goal'] else '') + '\n'
            '写卡要求：\n'
            '- 中文，平实具体，不写营销腔；标题不超过 18 个字，一句话不超过 40 个字。\n'
            '- 每张卡写清：为什么需要（用户的真问题）、怎么做（链路与依赖）、最小可行版本、风险与前提。拿不准的写成待验证，不编数据。\n'
            '- 不要和画布上已有的卡重复；relates 只能填大纲里方括号中的 id，没有合适的就留空数组。\n'
            '- 严格按用户要的数量给。')


def task_line(t, today):
    late = t['due'] and t['status'] != 'done' and t['due'] < today
    return (f"#{t['id']} [{STATUS.get(t['status'], t['status'])}] {t['priority'] or 'P1'} {t['title']} · 负责 {t['assignee'] or '未分配'}"
            f"{' · 验收 ' + t['acceptor'] if t['acceptor'] else ''}{' · ' + (t['start'] or '?') + '→' + t['due'] if t['due'] else ''}"
            f"{' · 已逾期' if late else ''}{' · 返工 ' + str(t['rework']) + ' 次' if t['rework'] else ''}")


def project_digest(c, me=None):
    """给 AI 的项目全貌：周期、任务、近期动态、版本、各人最新的上下文沉淀、画布卡片标题。"""
    today = time.strftime('%Y-%m-%d')
    pj, tasks = project_info(c), task_rows(c)
    parts = [f"今天 {today}。项目「{pj['name']}」，周期 {pj['start'] or '未设'} → {pj['end'] or '未设'}，目标：{pj['goal']}"]
    if me:
        mine = [t for t in tasks if t['assignee_id'] == me['id'] and t['status'] != 'done']
        wait = [t for t in tasks if t['status'] == 'review' and can_accept(me, t)]
        parts.append(f"提问的人：{me['name']}（{'管理员' if me['role'] == 'admin' else '成员'}）。TA 手上未完成的任务 {len(mine)} 个，等 TA 验收的 {len(wait)} 个。")
    parts.append('任务：\n' + ('\n'.join(task_line(t, today) for t in tasks) or '（还没有任务）'))
    steps = replay_steps(c, None, 14, 80)
    parts.append('最近两周的动态（旧→新）：\n' + ('\n'.join(step_line(s) for s in steps) or '（没有）'))
    ctx = c.execute('select x.*, u.name from contexts x left join users u on u.id=x.user_id where x.id in (select max(id) from contexts where pid=? group by ifnull(user_id,0))', (cur_pid(),)).fetchall()
    for x in ctx:
        d = json.loads(x['data'])
        parts.append(f"上下文沉淀（{x['name'] or '整个项目'}，{time.strftime('%m-%d', time.localtime(x['created']))}）：{d.get('summary', '')} 待办：{'；'.join(d.get('next', []))} 风险：{'；'.join(d.get('risks', []))}")
    h = head(c)
    if h:
        items = unpack(h).get('items', [])
        parts.append('画布上的卡片（标题）：' + '、'.join((x.get('title') or '')[:16] for x in items if x.get('title'))[:3000])
    return '\n\n'.join(parts)


def context_fallback(steps, tasks, uid):
    """没配 AI 时的沉淀：按规则从记录里整理。"""
    mine = [t for t in tasks if not uid or t['assignee_id'] == uid]
    return {'summary': f'最近记录 {len(steps)} 条：画布修改 {sum(1 for s in steps if s["kind"] == "canvas")} 次，任务操作 {sum(1 for s in steps if s["kind"] == "task")} 次。',
            'done': [f"#{t['id']} {t['title']}" for t in mine if t['status'] == 'done'][:8],
            'doing': [f"#{t['id']} {t['title']}（{STATUS[t['status']]}）" for t in mine if t['status'] in ('doing', 'review')][:8],
            'decisions': [s['text'] for s in steps if s['kind'] in ('major', 'personal')][:6],
            'risks': [f"#{t['id']} {t['title']} 已逾期" for t in mine if t['due'] and t['status'] != 'done' and t['due'] < time.strftime('%Y-%m-%d')][:6],
            'next': [f"#{t['id']} {t['title']}" for t in mine if t['status'] == 'todo'][:8]}


# ---------------- 多产品：模板、产品包、新建产品（11-15） ----------------
# 一个协作服务里可以放多个产品，每个产品各自一份画布、任务、版本、动态。
# 模板 = 去掉某个产品专属内容的画布骨架（产品名换成 {产品}），用来开下一个产品；
# 产品包 = 画布 + 项目设置 + 任务原样打包，用来备份或搬到另一台服务器。两种都是一个 JSON 文件（app = backclip3-product）。
PKG_APP = 'backclip3-product'
TOKEN = '{产品}'
ITEM_TYPES = {'root', 'region', 'node', 'principle', 'decision', 'screen', 'note', 'free'}
TEXT_FIELDS = ('title', 'sub', 'why', 'how', 'mvp', 'risk', 'text', 'latin', 'tag', 'chosen', 'kind')
SC0 = {'v': 3, 'f': 3, 'k': 3, 'c': 3}
# 产品自带的原型（11-26）：kind 填这里的键，页面「原型」标签放对应的原型（build.py 打进 DOCS）。只认白名单。
PROTOS = {'pisen-mvp': 'PISEN Next MVP 双端原型（背夹 + iPhone）'}


def blank_canvas():
    """空白框架：六个分区，每区一张起步卡，位置交给画布第一次打开时自动排。"""
    R = [('pos', 'L', '定位与用户', 'Position', '给谁用、解决什么问题、凭什么是我们', None),
         ('ix', 'L', '核心交互', 'Interaction', '入口、主流程、反馈：用户到底怎么用', None),
         ('work', 'R', '核心功能', 'P0 · Core', '必须有的功能，一张卡一件事', 'P0'),
         ('lab', 'R', '加分功能', 'P1 · Plus', '应该有 / 可以有的功能，先放这里再排优先级', 'P1'),
         ('dec', 'L', '待拍板', 'Decisions', '还没定的口径，写清几个选项', None),
         ('ms', 'L', '约束与里程碑', 'Milestones', '时间、成本、硬约束和版本节奏', None)]
    node = lambda i, p, t, s, pri: {'id': i, 'type': 'node', 'parent': p, 'title': t, 'sub': s, 'pri': pri, 'verdict': '待验证', 'evid': '未验证', 'sc': dict(SC0),
                                    'why': '', 'how': '', 'mvp': '', 'risk': '', 'x': 0, 'y': 0}
    items = [{'id': 'root', 'type': 'root', 'parent': None, 'title': f'{TOKEN} · 产品框架', 'sub': '一句话说清：给谁用、解决什么、凭什么能做', 'x': 0, 'y': 0}]
    for i, side, t, latin, sub, pri in R:
        r = {'id': i, 'type': 'region', 'parent': 'root', 'side': side, 'title': t, 'latin': latin, 'sub': sub, 'x': 0, 'y': 0}
        if pri:
            r['pri'] = pri
        items.append(r)
    items += [
        {'id': 'pos-line', 'type': 'principle', 'parent': 'pos', 'kind': '定位', 'title': '一句话定位', 'sub': f'{TOKEN}：给（谁）在（什么场景）解决（什么问题），比现在的办法好在（哪）。', 'x': 0, 'y': 0},
        {'id': 'pos-user', 'type': 'principle', 'parent': 'pos', 'kind': '用户', 'title': '目标用户', 'sub': '谁在什么时候用；最常见的一天是怎样的。', 'x': 0, 'y': 0},
        node('ix-main', 'ix', '主流程', '打开 → 做一件事 → 得到结果，三步以内', 'P0'),
        node('work-1', 'work', '核心功能 1', '一张卡只写一件事：用户要什么、我们怎么做', 'P0'),
        node('lab-1', 'lab', '加分功能 1', '想到就先放这里，评估后再排优先级', 'P1'),
        {'id': 'dec-1', 'type': 'decision', 'parent': 'dec', 'title': '（第一个要拍板的问题）', 'sub': '选项 A\n选项 B', 'x': 0, 'y': 0},
        {'id': 'ms-1', 'type': 'principle', 'parent': 'ms', 'kind': '里程碑', 'title': '第一个可演示版本', 'sub': '日期 · 要演示给谁看 · 演示什么', 'x': 0, 'y': 0},
    ]
    return {'items': items, 'links': [], 'seed': 0, 'relayout': True}


def _txt(s, a, b):
    return s.replace(a, b) if isinstance(s, str) and a else s


def templatize(data, opts, name=''):
    """把一个产品的画布去掉专属内容，变成模板：原型场景关联一律去掉；屏幕、便签、自由节点、卡片说明、评估按选项保留。"""
    keep = lambda t: not ((t == 'screen' and not opts.get('screens')) or (t == 'note' and not opts.get('notes')) or (t == 'free' and not opts.get('free')))
    items = []
    for it in data.get('items') or []:
        if not isinstance(it, dict) or not keep(it.get('type')):
            continue
        x = json.loads(json.dumps(it, ensure_ascii=False))
        x.pop('scene', None)
        if x.get('type') == 'root':   # 中心卡的一句话是原来那个产品的定位，模板里换回提示语
            x['sub'] = '一句话说清：给谁用、解决什么、凭什么能做'
        if x.get('type') in ('node', 'free'):
            if not opts.get('content', True):
                x.update(why='', how='', mvp='', risk='')
            if not opts.get('eval'):
                x.update(pri='TBD', verdict='待验证', evid='未验证', sc=dict(SC0))
                x.pop('flag', None)
        if x.get('type') == 'decision' and not opts.get('eval'):
            x.pop('chosen', None)
        for f in TEXT_FIELDS:
            x[f] = _txt(x.get(f), name, TOKEN) if f in x else None
            if x[f] is None:
                x.pop(f)
        items.append(x)
    ids = {x.get('id') for x in items}
    items = [x for x in items if not (x.get('type') == 'screen' and x.get('for') and x['for'] not in ids)]
    ids = {x.get('id') for x in items}
    links = [dict(l, label=_txt(l.get('label'), name, TOKEN)) for l in data.get('links') or [] if isinstance(l, dict) and l.get('from') in ids and l.get('to') in ids]
    return {'items': items, 'links': links, 'seed': 0, 'relayout': True}


def export_product(c, pid, mode, opts):
    """mode = template（模板）或 package（完整产品包）。"""
    pj = project_info(c, pid)
    h = head(c, pid)
    data = unpack(h) if h else {'items': [], 'links': []}
    uname_of = {r['id']: r['username'] for r in c.execute('select id,username from users')}
    tasks = [dict(r) for r in c.execute('select * from tasks where pid=? and deleted_at is null order by id', (pid,))]
    out = {'app': PKG_APP, 'v': 1, 'exported': bj(fmt='%Y-%m-%d %H:%M'), 'system': REL.get('version', ''), 'from': pj['name']}
    if mode == 'package':
        return out | {'kind': 'package', 'proto': pj['kind'] if pj['kind'] in PROTOS else None, 'project': {k: pj[k] for k in ('name', 'goal', 'start', 'end')}, 'canvas': {k: data.get(k) for k in ('items', 'links', 'seed')},
                      'tasks': [{'title': t['title'], 'status': t['status'], 'priority': t['priority'] or 'P1', 'start': t['start'], 'due': t['due'], 'note': t['note'] or '',
                                 'node_id': t['node_id'], 'assignee': uname_of.get(t['assignee_id']), 'accept_by': uname_of.get(t['accept_by']),
                                 'created_by': uname_of.get(t['created_by']), 'rework': t['rework'] or 0} for t in tasks]}
    name = str(opts.get('token') or '').strip()
    canvas = templatize(data, opts, name)
    ids = {x.get('id') for x in canvas['items']}
    tl = [{'title': _txt(t['title'], name, TOKEN), 'priority': t['priority'] or 'P1', 'note': _txt(t['note'] or '', name, TOKEN) if opts.get('content', True) else '',
           'node_id': t['node_id'] if t['node_id'] in ids else None} for t in tasks] if opts.get('tasks') else []
    return out | {'kind': 'template', 'template': {'name': str(opts.get('tname') or '').strip()[:40] or f"{pj['name']} 的骨架", 'desc': str(opts.get('tdesc') or '').strip()[:200], 'from': pj['name']},
                  'project': {'name': TOKEN, 'goal': _txt(pj['goal'], name, TOKEN) if opts.get('goal') else ''}, 'canvas': canvas, 'tasks': tl}


def parse_package(obj):
    """认三种文件：模板 / 产品包（app = backclip3-product），以及画布菜单里「导出画布（JSON）」的文件。"""
    if not isinstance(obj, dict):
        raise ValueError('不是 JSON 对象')
    if obj.get('app') == PKG_APP:
        kind = 'package' if obj.get('kind') == 'package' else 'template'
        canvas, project, tasks = obj.get('canvas') or {}, obj.get('project') or {}, obj.get('tasks') or []
    elif isinstance(obj.get('items'), list):
        kind, canvas, project, tasks = 'canvas', {'items': obj['items'], 'links': obj.get('links') or []}, {}, []
    else:
        raise ValueError('认不出这个文件：要是导出的产品模板、产品包或画布 JSON')
    items, links = canvas.get('items'), canvas.get('links') or []
    if not isinstance(items, list) or not items or len(items) > 4000:
        raise ValueError('画布里没有卡片，或卡片多得不正常')
    seen = set()
    for x in items:
        if not isinstance(x, dict) or not isinstance(x.get('id'), str) or x.get('type') not in ITEM_TYPES or x['id'] in seen:
            raise ValueError('画布卡片格式不对（缺 id / type，或 id 重复）')
        seen.add(x['id'])
    if not isinstance(links, list) or len(links) > 8000 or any(not isinstance(l, dict) or l.get('from') not in seen or l.get('to') not in seen for l in links):
        raise ValueError('连线格式不对，或连到了不存在的卡片')
    if not isinstance(tasks, list) or len(tasks) > 2000:
        raise ValueError('任务列表格式不对')
    return {'kind': kind, 'canvas': {'items': items, 'links': links, 'seed': 0, 'relayout': bool(canvas.get('relayout')) or kind == 'template'},
            'project': project if isinstance(project, dict) else {}, 'tasks': [t for t in tasks if isinstance(t, dict) and str(t.get('title') or '').strip()],
            'template': obj.get('template') if isinstance(obj.get('template'), dict) else None,
            'proto': obj.get('proto') if obj.get('proto') in PROTOS else None}


def instantiate(pkg, name, brief=''):
    """把模板里的 {产品} 换成新产品名；brief 写进中心卡的一句话。"""
    canvas = json.loads(json.dumps(pkg['canvas'], ensure_ascii=False))
    for x in canvas['items']:
        for f in TEXT_FIELDS:
            if isinstance(x.get(f), str):
                x[f] = x[f].replace(TOKEN, name)
    for l in canvas['links']:
        if isinstance(l.get('label'), str):
            l['label'] = l['label'].replace(TOKEN, name)
    root = next((x for x in canvas['items'] if x.get('type') == 'root'), None)
    if not root:
        root = {'id': 'root', 'type': 'root', 'parent': None, 'title': f'{name} · 产品框架', 'sub': '', 'x': 0, 'y': 0}
        canvas['items'].insert(0, root)
        canvas['relayout'] = True
    if brief:
        root['sub'] = brief
    return canvas


def products_list(c, archived=False):
    out = []
    for p in c.execute('select * from products' + ('' if archived else ' where ifnull(archived,0)=0') + ' order by id').fetchall():
        h = c.execute('select id,created,data from revisions where pid=? order by id desc limit 1', (p['id'],)).fetchone()
        items = (unpack(h) or {}).get('items', []) if h else []
        root = next((x for x in items if x.get('type') == 'root'), None)
        t = c.execute("select count(*) as n, sum(case when status<>'done' then 1 else 0 end) as open from tasks where pid=? and deleted_at is null", (p['id'],)).fetchone()
        last = c.execute('select max(created) from activity where pid=?', (p['id'],)).fetchone()[0]
        name = project_info(c, p['id'])['name']
        out.append({'id': p['id'], 'name': name, 'kind': p['kind'] or 'generic', 'archived': p['archived'] or 0, 'created': p['created'],
                    'cards': sum(1 for x in items if x.get('type') in ('node', 'free', 'principle', 'decision')), 'screens': sum(1 for x in items if x.get('type') == 'screen'),
                    'tasks': t['n'] or 0, 'open': t['open'] or 0, 'updated': max(last or 0, h['created'] if h else 0) or p['created'],
                    'token': ((root.get('title') or '').split(' · ')[0].strip() if root else '') or name,
                    'source': json.loads(p['source'] or '{}')})
    return out


# ---------------- MCP：给 Claude Code 等外部 AI 的工具（11-16，借鉴 EasyDraw 的 MCP 接入） ----------------
MCP_VERSIONS = ('2025-06-18', '2025-03-26', '2024-11-05')
TREE_TYPES = {'root', 'region', 'node', 'principle', 'decision', 'free'}
SK_EL = {'text', 'rect', 'button', 'image', 'input', 'line', 'circle'}
SK_DEV = {'phone': (390, 844), 'tablet': (820, 1180), 'desktop': (1440, 900), 'backclip': (480, 600), 'watch': (396, 484)}
MCP_GUIDE = ('这是一个产品协作平台（产品画布 + 原型草图 + 项目任务）。你代表发令牌的那个人在改，每次修改都会标「经 AI · 令牌名」，人能在「项目 → 版本」里单独撤回。\n'
             '规则：1) 先 get_status、get_outline 看清楚再改；2) 用 apply_operations 改，一次只做一件事，只动用户要你动的卡；3) 不删别人的卡和任务，要删先问用户；'
             '4) 大改之前先 save_version 存个人版本；5) 改完告诉用户改了哪几张卡（id）、新的修订号 rev，请用户在浏览器里看。\n'
             '画原型草图用 create_sketch 或 apply_operations 的 sketch 操作：低保真线框，中性色；手机画板 390×844，桌面 1440×900，背夹屏 480×600；'
             '左右留 24px，元素之间 12–24px；图片位用 image 元素（灰底加小图标），分隔线用 line（h=0），按钮用 button（variant=primary 主 / secondary 次）；'
             '内容超出画板会自动长高，不要为了塞进首屏去压缩内容。')
_EL_SCHEMA = {'type': 'object', 'description': '草图元素。坐标以画板左上角为原点，单位 px',
              'properties': {'id': {'type': 'string'}, 'type': {'type': 'string', 'enum': sorted(SK_EL)}, 'x': {'type': 'number'}, 'y': {'type': 'number'},
                             'w': {'type': 'number'}, 'h': {'type': 'number'}, 'text': {'type': 'string'}, 'size': {'type': 'number', 'description': '字号，默认 16'},
                             'bold': {'type': 'boolean'}, 'align': {'type': 'string', 'enum': ['left', 'center', 'right']}, 'variant': {'type': 'string', 'enum': ['primary', 'secondary']},
                             'fill': {'type': 'string', 'description': '#RRGGBB'}, 'color': {'type': 'string', 'description': '#RRGGBB'}, 'radius': {'type': 'number'}},
              'required': ['type', 'x', 'y', 'w', 'h']}
_P = {'product': {'type': 'integer', 'description': '产品 id，不填就是接入时指定的产品（默认 1 号）'}}
MCP_TOOLS = [
    {'name': 'get_status', 'description': '我是谁、当前产品、所有产品、画布修订号和卡片数。第一步先调它。', 'inputSchema': {'type': 'object', 'properties': dict(_P)}},
    {'name': 'list_products', 'description': '列出平台上的产品（每个产品各有画布、任务、版本）。', 'inputSchema': {'type': 'object', 'properties': {}}},
    {'name': 'get_outline', 'description': '画布大纲：每张卡的 id、类型、标题、父卡、优先级；草图带画板尺寸和元素数；以及连线。改之前先看它。',
     'inputSchema': {'type': 'object', 'properties': dict(_P)}},
    {'name': 'get_items', 'description': '按 id 读卡片的全部字段（草图会带全部元素 els）。', 'inputSchema': {'type': 'object', 'properties': dict(_P, ids={'type': 'array', 'items': {'type': 'string'}}), 'required': ['ids']}},
    {'name': 'apply_operations', 'description': (
        '改画布，一次提交一组操作，存成一条修订。operations 里每项是：'
        '{"op":"create","ref":"临时名","item":{"type":"node|region|principle|decision|free|note|sketch","title":"…","parent":"父卡 id 或同批的 ref","sub":"一句话","why":"…","how":"…","mvp":"…","risk":"…","pri":"P0|P1|P2|TBD"}}；'
        '{"op":"update","id":"卡片 id","patch":{字段:值}}；{"op":"delete","id":"…"}（连子卡一起删，先问用户）；'
        '{"op":"link","from":"id","to":"id","label":"关系"}；{"op":"unlink","id":"连线 id"}；'
        '{"op":"sketch","id":"草图 id","add":[元素],"update":[{"id":"元素 id",…要改的字段}],"remove":["元素 id"],"title":"…","dev":"phone|desktop|backclip|tablet|watch"}。'
        '新卡片不用给位置，画布会自动排。'),
     'inputSchema': {'type': 'object', 'properties': dict(_P, base_rev={'type': 'integer', 'description': '你读到的修订号（get_outline 返回的 rev）'},
                                                          operations={'type': 'array', 'items': {'type': 'object'}}), 'required': ['operations']}},
    {'name': 'create_sketch', 'description': '新建一张可编辑的原型草图（低保真线框）。for 填功能卡 id 就会排在那张卡旁边；人能在画布上双击继续改。',
     'inputSchema': {'type': 'object', 'properties': dict(_P, title={'type': 'string'}, **{'for': {'type': 'string', 'description': '关联的功能卡 id'}},
                                                          device={'type': 'string', 'enum': sorted(SK_DEV)}, width={'type': 'number'}, height={'type': 'number'},
                                                          elements={'type': 'array', 'items': _EL_SCHEMA}), 'required': ['title', 'elements']}},
    {'name': 'list_tasks', 'description': '项目任务列表；status 可选 todo / doing / review / done。', 'inputSchema': {'type': 'object', 'properties': dict(_P, status={'type': 'string'})}},
    {'name': 'create_task', 'description': '新建任务。assignee 填成员姓名或拼音登录名；due / start 用 YYYY-MM-DD；node_id 关联画布卡。',
     'inputSchema': {'type': 'object', 'properties': dict(_P, title={'type': 'string'}, priority={'type': 'string', 'enum': ['P0', 'P1', 'P2']}, assignee={'type': 'string'},
                                                          due={'type': 'string'}, start={'type': 'string'}, node_id={'type': 'string'}, note={'type': 'string'}), 'required': ['title']}},
    {'name': 'update_task', 'description': '改任务：status（todo/doing/review，已验收要验收人点）、assignee、due、priority、note；comment 加评论。',
     'inputSchema': {'type': 'object', 'properties': dict(_P, id={'type': 'integer'}, title={'type': 'string'}, status={'type': 'string'}, priority={'type': 'string'}, assignee={'type': 'string'},
                                                          due={'type': 'string'}, start={'type': 'string'}, note={'type': 'string'}, comment={'type': 'string'}, why={'type': 'string'}), 'required': ['id']}},
    {'name': 'save_version', 'description': '存一个个人版本（大改之前先存，方便整体退回）。', 'inputSchema': {'type': 'object', 'properties': dict(_P, message={'type': 'string'}), 'required': ['message']}},
]


def outline_row(x):
    r = {k: x.get(k) for k in ('id', 'type', 'title', 'parent', 'for', 'pri', 'verdict') if x.get(k) not in (None, '')}
    if x.get('type') == 'note':
        r['text'] = (x.get('text') or '')[:60]
    if x.get('type') == 'sketch':
        r.update(dev=x.get('dev'), w=x.get('w'), h=x.get('h'), elements=len(x.get('els') or []))
    if x.get('type') == 'screen':
        r['tpl'] = x.get('tpl')
    return r


def _num(v, lo, hi, d):
    try:
        v = float(v)
    except (TypeError, ValueError):
        return d
    return max(lo, min(hi, round(v, 1)))


def clean_el(e, old=None):
    """草图元素：只留认得的字段，数值夹在范围里，颜色只认 #RRGGBB。"""
    if not isinstance(e, dict):
        raise ValueError('草图元素要是对象')
    out = dict(old or {})
    t = e.get('type', out.get('type'))
    if t not in SK_EL:
        raise ValueError(f'草图元素类型只能是 {"/".join(sorted(SK_EL))}')
    out['type'] = t
    out['id'] = str(e.get('id') or out.get('id') or 'e-' + secrets.token_hex(3))[:40]
    for k, lo, hi, d in (('x', -2000, 8000, 24), ('y', -2000, 16000, 24), ('w', 0, 8000, 120), ('h', 0, 16000, 40), ('size', 8, 96, 16), ('radius', 0, 400, 0)):
        if k in e:
            out[k] = _num(e[k], lo, hi, d)
        elif k in ('x', 'y', 'w', 'h') and k not in out:
            out[k] = d if k != 'h' or t != 'line' else 0
    for k in ('text',):
        if k in e:
            out[k] = str(e[k])[:2000]
    for k in ('bold',):
        if k in e:
            out[k] = bool(e[k])
    if e.get('align') in ('left', 'center', 'right'):
        out['align'] = e['align']
    if e.get('variant') in ('primary', 'secondary'):
        out['variant'] = e['variant']
    for k in ('fill', 'color'):
        if k in e:
            if e[k] in (None, ''):
                out.pop(k, None)
            elif isinstance(e[k], str) and re.fullmatch(r'#[0-9A-Fa-f]{6}', e[k]):
                out[k] = e[k].upper()
            else:
                raise ValueError('颜色写成 #RRGGBB')
    if t == 'text' and 'h' not in e and not old:
        size, w = out.get('size', 16), max(20, out['w'])
        out['h'] = round(max(1, -(-len(out.get('text', '')) * size // w)) * size * 1.45)
    return out


def grow_sketch(sk):
    bottom = max([0] + [float(e.get('y') or 0) + float(e.get('h') or 0) for e in sk.get('els') or []]) + 24
    if bottom > float(sk.get('h') or 0):
        sk['h'] = int(-(-bottom // 4) * 4)


def apply_ops(data, ops, who, kind):
    """把一组操作叠到最新的画布上：create / update / delete / link / unlink / sketch。返回 (新画布, {ref: 新 id}, 做了什么)。"""
    d = json.loads(json.dumps({'items': data.get('items') or [], 'links': data.get('links') or [], 'seed': data.get('seed') or 0}, ensure_ascii=False))
    by = {x['id']: x for x in d['items'] if isinstance(x, dict) and x.get('id')}
    refs, done = {}, []
    rid = lambda v: refs.get(v, v) if isinstance(v, str) else v
    if len(ops) > 200:
        raise ValueError('一次最多 200 个操作')
    for n, op in enumerate(ops, 1):
        if not isinstance(op, dict):
            raise ValueError(f'第 {n} 个操作不是对象')
        k = op.get('op')
        if k == 'create':
            it = dict(op.get('item') or {})
            t = it.get('type')
            if t not in TREE_TYPES - {'root'} | {'note', 'sketch'}:
                raise ValueError(f'第 {n} 个：create 的 type 只能是 region/node/principle/decision/free/note/sketch')
            new_id = str(it.get('id') or '')
            if not new_id or new_id in by:
                new_id = f'ai-{t}-' + secrets.token_hex(3)
            it['id'], it['x'], it['y'], it['needsPlace'] = new_id, 0, 0, True
            if 'parent' in it:
                it['parent'] = rid(it['parent'])
            if 'for' in it:
                it['for'] = rid(it['for'])
            if t in TREE_TYPES and t != 'free':
                if not it.get('parent') or it['parent'] not in by:
                    raise ValueError(f'第 {n} 个：{t} 要有 parent（父卡 id）')
            if t in ('node', 'free'):
                it.setdefault('pri', 'TBD'); it.setdefault('verdict', '待验证'); it.setdefault('evid', '未验证'); it.setdefault('sc', dict(SC0))
                for f in ('sub', 'why', 'how', 'mvp', 'risk'):
                    it.setdefault(f, '')
            if t == 'decision':
                it.setdefault('sub', '方案 A\n方案 B')
            if t == 'principle':
                it.setdefault('kind', '原则')
            if t == 'note':
                it.setdefault('color', 'y'); it['text'] = str(it.get('text') or it.get('title') or '')
            if t == 'sketch':
                dev = it.get('dev') if it.get('dev') in SK_DEV else ('backclip' if kind == 'backclip' else 'phone')
                it['dev'] = dev
                it['w'] = _num(it.get('w'), 120, 4000, SK_DEV[dev][0]) if it.get('w') else SK_DEV[dev][0]
                it['h'] = _num(it.get('h'), 120, 8000, SK_DEV[dev][1]) if it.get('h') else SK_DEV[dev][1]
                it['els'] = [clean_el(e) for e in (it.get('els') or [])][:400]
                it['ai'] = who
                if it.get('for') and it['for'] not in by:
                    it['for'] = None
                grow_sketch(it)
            it['title'] = str(it.get('title') or ('新草图' if t == 'sketch' else '新节点'))[:80]
            d['items'].append(it); by[new_id] = it
            if op.get('ref'):
                refs[str(op['ref'])] = new_id
            done.append(f"新建{t}「{it['title']}」{new_id}")
        elif k == 'update':
            it = by.get(rid(op.get('id')))
            if not it:
                raise ValueError(f'第 {n} 个：没有卡片 {op.get("id")}')
            patch = {f: v for f, v in (op.get('patch') or {}).items() if f not in ('id', 'type', 'needsPlace')}
            if 'parent' in patch and patch['parent'] not in by:
                raise ValueError(f'第 {n} 个：父卡 {patch["parent"]} 不存在')
            if it.get('type') == 'sketch' and 'els' in patch:
                patch['els'] = [clean_el(e) for e in patch['els'] or []][:400]
            it.update(patch)
            if it.get('type') == 'sketch':
                it['ai'] = who; grow_sketch(it)
            done.append(f"改了「{it.get('title') or it.get('text', '')[:12]}」{it['id']}：{'、'.join(patch)}")
        elif k == 'delete':
            x = rid(op.get('id'))
            if x not in by or by[x].get('type') == 'root':
                raise ValueError(f'第 {n} 个：没有卡片 {x}，或者它是根卡（不能删）')
            dead, stack = {x}, [x]
            while stack:
                c = stack.pop()
                for y in d['items']:
                    if (y.get('parent') == c or y.get('for') == c) and y['id'] not in dead:
                        dead.add(y['id']); stack.append(y['id'])
            d['items'] = [y for y in d['items'] if y['id'] not in dead]
            d['links'] = [l for l in d['links'] if l.get('from') not in dead and l.get('to') not in dead]
            for y in dead:
                by.pop(y, None)
            done.append(f'删除 {x}（连带 {len(dead) - 1} 张）')
        elif k == 'link':
            a, b = rid(op.get('from')), rid(op.get('to'))
            if a not in by or b not in by:
                raise ValueError(f'第 {n} 个：连线两头的卡片要存在')
            lid = 'ai-k' + secrets.token_hex(3)
            d['links'].append({'id': lid, 'from': a, 'to': b, 'label': str(op.get('label') or '')[:60]})
            done.append(f'连线 {a} → {b}')
        elif k == 'unlink':
            before = len(d['links'])
            d['links'] = [l for l in d['links'] if not (l.get('id') == op.get('id') or (op.get('from') and l.get('from') == rid(op.get('from')) and l.get('to') == rid(op.get('to'))))]
            done.append(f'去掉 {before - len(d["links"])} 条连线')
        elif k == 'sketch':
            sk = by.get(rid(op.get('id')))
            if not sk or sk.get('type') != 'sketch':
                raise ValueError(f'第 {n} 个：{op.get("id")} 不是草图')
            els = sk.setdefault('els', [])
            em = {e.get('id'): e for e in els}
            for rm in op.get('remove') or []:
                els[:] = [e for e in els if e.get('id') != rm]
            for u in op.get('update') or []:
                old = em.get((u or {}).get('id'))
                if not old:
                    raise ValueError(f"第 {n} 个：草图里没有元素 {(u or {}).get('id')}")
                old.update(clean_el(u, old))
            for e in op.get('add') or []:
                els.append(clean_el(e))
            for f in ('title',):
                if op.get(f):
                    sk[f] = str(op[f])[:80]
            if op.get('dev') in SK_DEV:
                sk['dev'] = op['dev']; sk['w'], sk['h'] = SK_DEV[op['dev']][0], max(SK_DEV[op['dev']][1], sk.get('h') or 0)
            sk['ai'] = who; grow_sketch(sk)
            done.append(f"改草图「{sk.get('title')}」：加 {len(op.get('add') or [])}、改 {len(op.get('update') or [])}、删 {len(op.get('remove') or [])} 个元素")
        else:
            raise ValueError(f'第 {n} 个：不认识的操作 {k}（可用 create/update/delete/link/unlink/sketch）')
    return d, refs, done


# ---------------- 展示码（12-01）：公开链接 + 二维码，扫码看产品说明书和原型 ----------------
# 内容（每一节的文案、画面）在 mvp30/展示/content.js；这里只存每个码选了哪几节、改过的文案和发布的快照。
# 访客页 server/showcase/page.html 由 build.py 生成；画面和原型由 deploy.sh 拷到 server/showcase/，本机开发直接读 mvp30/。
from qr import matrix as qr_matrix   # noqa: E402

SC_DIR = HERE / 'showcase'
SC_KINDS = {'pisen-mvp'}   # 内容库是这个产品的画布卡片和原型截图
SC_BLOCKS = ('keys', 'rec', 'ding', 'ride', 'price', 'badge', 'ai', 'pair')
SC_TXT = {'title': 24, 'line': 60, 'sub': 40, 'foot': 40}
SC_ID = re.compile(r'^[A-Za-z0-9]{8,16}$')
SC_ASSET = re.compile(r'^/a/([a-z0-9_]{1,40})\.webp$')
_sc_cache = {}


def sc_path(*cands):
    return next((x for x in cands if x.exists()), cands[-1])


SC_SHOTS = sc_path(SC_DIR / 'shots', HERE.parent / 'mvp30' / '展示' / 'shots')
SC_PROTO = sc_path(SC_DIR / 'proto.html', HERE.parent / 'mvp30' / 'PISEN_Next_MVP原型.html')


def sc_cached(key, path, make):
    """按文件修改时间缓存（原文和 gzip 各一份），部署换了文件自动重读。"""
    mt = path.stat().st_mtime if path.exists() else 0
    hit = _sc_cache.get(key)
    if not hit or hit[0] != mt:
        raw = make(path.read_text(encoding='utf-8')).encode('utf-8') if path.exists() else b''
        hit = _sc_cache[key] = (mt, raw, gzip.compress(raw, 6))
    return hit


def sc_proto_text(html):   # 嵌进访客页的原型：去掉 Google Fonts（微信里连不上会卡住），加一个让外面切场景的钩子
    html = re.sub(r'<link[^>]+fonts\.(googleapis|gstatic)\.com[^>]*>\s*', '', html)
    a = 'setInterval(tick, 200);\nphSync();'
    return html.replace(a, a + '\nwindow.__ev = s => eval(s);', 1) if html.count(a) == 1 else html


def sc_txt(v, n):
    return ''.join(ch for ch in str(v or '') if ch.isprintable() or ch == '\n').strip()[:n]


def sc_clean(cfg):
    """只留认识的字段、限长；文案在页面上一律转义显示。"""
    cfg = cfg if isinstance(cfg, dict) else {}
    out = {k: sc_txt(cfg.get(k), n).replace('\n', ' ') for k, n in SC_TXT.items()}
    blocks = []
    for k in cfg.get('blocks') or []:
        if k in SC_BLOCKS and k not in blocks:
            blocks.append(k)
    if not blocks:
        raise ValueError('至少留一节')
    off = [k for k in (cfg.get('off') or []) if k in SC_BLOCKS and k not in blocks]
    out.update(blocks=blocks, off=off + [k for k in SC_BLOCKS if k not in blocks and k not in off],
               trust=bool(cfg.get('trust', True)), live=bool(cfg.get('live', True)), edits={})
    for k, e in (cfg.get('edits') or {}).items():
        if k not in SC_BLOCKS or not isinstance(e, dict):
            continue
        d = {}
        if 't' in e:
            d['t'] = sc_txt(e['t'], 24).replace('\n', ' ')
        if 'one' in e:
            d['one'] = sc_txt(e['one'], 200).replace('\n', ' ')
        if isinstance(e.get('pts'), list):
            d['pts'] = [x for x in (sc_txt(y, 40).replace('\n', ' ') for y in e['pts'][:3]) if x]
        if d:
            out['edits'][k] = d
    return out


def sc_day(t=None):
    return bj(t, '%Y-%m-%d')


# ---------------- HTTP ----------------
class H(BaseHTTPRequestHandler):
    server_version = 'backclip-collab/0.1'

    # ---- 基础 ----
    def _send(self, code, obj=None, body=None, ctype='application/json; charset=utf-8', headers=None, cache='no-store'):
        if getattr(self, '_capturing', False):   # MCP 工具复用现成的接口处理函数：结果收回来，不写给浏览器
            self._cap = (code, obj)
            return
        data = body if body is not None else json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', cache)
        self.send_header('X-Content-Type-Options', 'nosniff')
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(data)

    def _json(self):
        n = int(self.headers.get('Content-Length') or 0)
        if n > 8_000_000:
            raise ValueError('请求太大')
        return json.loads(self.rfile.read(n) or b'{}')

    def _user(self):
        REQ.token = None
        auth = self.headers.get('Authorization') or ''
        if auth[:7].lower() == 'bearer ':   # 外部 AI（MCP 等）用「AI 接入令牌」：代表发令牌的那个人，它的修改一律标「经 AI · 令牌名」
            h = hashlib.sha256(auth[7:].strip().encode('utf-8')).hexdigest()
            with db() as c:
                t = c.execute('select * from tokens where hash=? and revoked is null', (h,)).fetchone()
                u = t and c.execute('select id,username,name,role,must_change,disabled from users where id=?', (t['user_id'],)).fetchone()
                if not u or u['disabled']:
                    return None
                c.execute('update tokens set last=? where id=?', (time.time(), t['id']))
            REQ.token = t['id']
            if not getattr(REQ, 'agent', ''):
                REQ.agent = clean_agent(t['name']) or 'MCP'
            return u
        ck = SimpleCookie(self.headers.get('Cookie') or '')
        tok = ck[COOKIE].value if COOKIE in ck else ''
        if not tok:
            return None
        with db() as c:
            s = c.execute('select * from sessions where token=?', (tok,)).fetchone()
            if not s or time.time() - s['created'] > SESSION_DAYS * 86400:
                return None
            c.execute('update sessions set last=? where token=?', (time.time(), tok))
            u = c.execute('select id,username,name,role,must_change,disabled from users where id=?', (s['user_id'],)).fetchone()
            return None if not u or u['disabled'] else u

    def log_message(self, fmt, *args):
        pass

    def _product(self, q=None, page=False):
        """这次请求是哪个产品：接口看请求头 X-Backclip-Product（或 ?p=），打开页面时还认上次用的（Cookie）。没有这个产品返回 None。"""
        v = self.headers.get('X-Backclip-Product') or ((q or {}).get('p') or [''])[0]
        if not v and page:
            ck = SimpleCookie(self.headers.get('Cookie') or '')
            v = ck[PCOOKIE].value if PCOOKIE in ck else ''
        try:
            pid = int(v) if v else 1
        except ValueError:
            return None
        with db() as c:
            return pid if c.execute('select 1 from products where id=?', (pid,)).fetchone() else None

    # ---- 路由 ----
    def _path(self):
        p = urlparse(self.path).path
        if BASE and (p == BASE or p.startswith(BASE + '/')):
            p = p[len(BASE):] or '/'
        return p

    def do_GET(self):
        REQ.agent = clean_agent(self.headers.get('X-Backclip-Agent'))
        REQ.pid = 1
        u = urlparse(self.path)
        p, q = self._path(), parse_qs(u.query)
        if p == '/login':
            html = (HERE / 'login.html').read_text(encoding='utf-8')
            html = html.replace('<head>', f'<head>\n<script>window.BACKCLIP_BASE = {json.dumps(BASE)};</script>', 1)
            return self._send(200, body=html.encode('utf-8'), ctype='text/html; charset=utf-8')
        if p == '/healthz':  # 部署前 deploy.sh 用它核对线上是哪一版，免得把别人新部署的版本盖掉
            return self._send(200, {'ok': True, 'version': REL.get('version', ''), 'commit': REL.get('commit', '')})
        if p == '/s' or p.startswith('/s/'):   # 展示码：不用登录，只给已发布的那一版
            return self.showcase_public(p)
        me = self._user()
        if not me:
            if p.startswith('/api/') or p.startswith('/v1/'):
                return self._send(401, {'error': '请先登录'})
            return self._send(302, body=b'', headers={'Location': BASE + '/login'})
        page = p in ('/', '/index.html')
        pid = self._product(q, page)
        if pid is None:
            if not page:
                return self._send(404, {'error': '没有这个产品'})
            pid = 1
        REQ.pid = pid
        if page:
            html = INDEX.read_text(encoding='utf-8')
            with db() as c:
                pj = project_info(c)
                plist = [{'id': x['id'], 'name': x['name'], 'kind': x['kind']} for x in products_list(c)]
            cfg = json.dumps({'user': dict(me), 'ai': bool(ai_proxy and ai_proxy.client), 'base': BASE,
                              'product': {'id': pid, 'name': pj['name'], 'kind': pj['kind'], 'goal': pj['goal']}, 'products': plist}, ensure_ascii=False)
            html = html.replace('<head>', f'<head>\n<script>window.BACKCLIP_SERVER = {cfg};</script>', 1)
            return self._send(200, body=html.encode('utf-8'), ctype='text/html; charset=utf-8',
                              headers={'Set-Cookie': f'{PCOOKIE}={pid}; Path={CK_PATH}; Max-Age={SESSION_DAYS * 86400}; SameSite=Lax'})
        if p == '/api/showcases':
            with db() as c:
                pr = product_row(c)
                rows = c.execute('select * from showcases where pid=? order by created', (pid,)).fetchall()
                return self._send(200, {'allowed': bool(pr and pr['kind'] in SC_KINDS), 'showcases': [self.sc_item(c, r) for r in rows]})
        if p == '/showcase/proto' or p.startswith('/showcase/a/'):   # 平台里的手机预览用（要登录）；访客走 /s/<码>/…
            return self.sc_file(p[len('/showcase'):])
        if p == '/api/products':
            with db() as c:
                return self._send(200, {'products': products_list(c, bool(q.get('all'))), 'current': pid})
        if p == '/api/tokens':
            with db() as c:
                rows = c.execute('select t.id,t.name,t.created,t.last,t.revoked,t.user_id,u.name as owner from tokens t left join users u on u.id=t.user_id'
                                 + ('' if me['role'] == 'admin' else ' where t.user_id=?') + ' order by t.id desc', () if me['role'] == 'admin' else (me['id'],)).fetchall()
            return self._send(200, {'tokens': [dict(r) for r in rows]})
        if p == '/mcp':
            return self._send(405, {'error': 'MCP 只收 POST'}, headers={'Allow': 'POST'})
        if p.startswith('/api/products/') and p.endswith('/export'):
            try:
                xp = int(p.split('/')[3])
            except ValueError:
                return self._send(404, {'error': '没有这个产品'})
            mode = 'package' if (q.get('mode') or [''])[0] == 'package' else 'template'
            opts = {k: (q.get(k) or [''])[0] == '1' for k in ('screens', 'notes', 'free', 'content', 'eval', 'tasks', 'goal')}
            if not q.get('content'):
                opts['content'] = True
            opts.update(token=(q.get('token') or [''])[0][:40], tname=(q.get('tname') or [''])[0], tdesc=(q.get('tdesc') or [''])[0])
            with db() as c:
                if not product_row(c, xp):
                    return self._send(404, {'error': '没有这个产品'})
                out = export_product(c, xp, mode, opts)
                REQ.pid = xp
                log(c, me['id'], 'project', ('导出了完整产品包' if mode == 'package' else f"导出了产品模板「{out['template']['name']}」"))
            return self._send(200, out)
        if p == '/api/me':
            return self._send(200, dict(me))
        if p == '/api/users':
            with db() as c:
                rows = [dict(r) for r in c.execute('select id,username,name,role,ifnull(disabled,0) as disabled from users order by id')]
            return self._send(200, {'users': rows})
        if p == '/api/admin/users':
            if me['role'] != 'admin':
                return self._send(403, {'error': '只有管理员能进后台'})
            with db() as c:
                return self._send(200, {'users': admin_users(c), 'log': [dict(r) for r in c.execute(
                    "select a.created,a.kind,a.text,a.agent,u.name from activity a left join users u on u.id=a.user_id where a.kind in ('account','login') order by a.id desc limit 60")]})
        if p == '/api/canvas':
            with db() as c:
                r = head(c)
                if not r:
                    return self._send(200, {'rev': 0, 'data': None})
                a = c.execute('select name from users where id=?', (r['author_id'],)).fetchone()
                return self._send(200, {'rev': r['id'], 'data': unpack(r), 'author': a['name'] if a else '', 'at': r['updated'] or r['created']})
        if p == '/api/canvas/head':
            with db() as c:
                r = c.execute('select r.id, r.updated, r.created, u.name from revisions r left join users u on u.id=r.author_id where r.pid=? order by r.id desc limit 1', (pid,)).fetchone()
            return self._send(200, {'rev': r['id'] if r else 0, 'author': r['name'] if r else '', 'at': (r['updated'] or r['created']) if r else 0})
        if p == '/api/revisions':
            lim = min(300, int((q.get('limit') or ['100'])[0]))
            return self._send(200, {'revisions': history(lim)})
        if p.startswith('/api/revisions/'):
            rid = int(p.rsplit('/', 1)[1])
            with db() as c:
                r = c.execute('select * from revisions where id=? and pid=?', (rid, pid)).fetchone()
            return self._send(200 if r else 404, {'rev': rid, 'data': unpack(r)} if r else {'error': '没有这个版本'})
        if p == '/api/tasks':
            with db() as c:
                return self._send(200, {'tasks': task_rows(c)})
        if p.startswith('/api/tasks/') and p.endswith('/events'):
            with db() as c:
                rows = [dict(r) for r in c.execute('select e.id,e.created,e.kind,e.text,u.name from task_events e left join users u on u.id=e.user_id join tasks t on t.id=e.task_id where e.task_id=? and t.pid=? order by e.id', (int(p.split('/')[3]), pid))]
            return self._send(200, {'events': rows})
        if p == '/api/project':
            with db() as c:
                return self._send(200, project_info(c))
        if p == '/api/replay':
            uid = int((q.get('user_id') or ['0'])[0]) or None
            days = max(1, min(60, int((q.get('days') or ['7'])[0])))
            with db() as c:
                return self._send(200, {'steps': replay_steps(c, uid, days)})
        if p == '/api/contexts':
            with db() as c:
                rows = [dict(r) | {'data': json.loads(r['data'])} for r in c.execute('select x.*, u.name as user, a.name as author from contexts x left join users u on u.id=x.user_id left join users a on a.id=x.author_id where x.pid=? order by x.id desc limit 60', (pid,))]
            return self._send(200, {'contexts': rows})
        if p == '/api/activity':
            with db() as c:
                rows = [dict(r) for r in c.execute("select a.id,a.created,a.kind,a.text,a.agent,u.name from activity a left join users u on u.id=a.user_id where a.pid=? or a.kind='system' order by a.id desc limit 120", (pid,))]
            return self._send(200, {'activity': rows})
        if p == '/api/releases':
            with db() as c:
                rows = [dict(r) | {'changes': json.loads(r['changes'] or '[]')} for r in c.execute('select * from releases order by id desc limit 60')]
            return self._send(200, {'releases': rows, 'current': REL.get('version', '')})
        if p.startswith('/v1/health'):
            ok = bool(ai_proxy and ai_proxy.client)
            return self._send(200, {'ok': ok, 'model': ai_proxy.MODEL if ai_proxy else '', 'provider': ai_proxy.PROVIDER if ai_proxy else '',
                                    'error': '' if ok else f"服务器上还没配 {ai_proxy.KEY_ENV if ai_proxy else 'AI 密钥'}"})
        self._send(404, {'error': 'not found'})

    def do_POST(self):
        REQ.agent = clean_agent(self.headers.get('X-Backclip-Agent'))
        REQ.pid = 1
        p = self._path()
        try:
            req = self._json()
        except Exception as e:
            return self._send(400, {'error': f'请求格式不对：{e}'})
        if p == '/api/login':
            return self.login(req)
        me = self._user()
        if not me:
            return self._send(401, {'error': '请先登录'})
        if p == '/api/logout':
            ck = SimpleCookie(self.headers.get('Cookie') or '')
            with db() as c:
                c.execute('delete from sessions where token=?', (ck[COOKIE].value if COOKIE in ck else '',))
            return self._send(200, {'ok': True}, headers={'Set-Cookie': f'{COOKIE}=; Path={CK_PATH}; Max-Age=0; HttpOnly; SameSite=Lax'})
        if p == '/api/password':
            return self.password(me, req)
        pid = self._product(parse_qs(urlparse(self.path).query))
        if pid is None:
            return self._send(404, {'error': '没有这个产品'})
        REQ.pid = pid
        if me['must_change'] and not p.startswith('/api/presence'):
            return self._send(403, {'error': '首次登录请先修改密码', 'must_change': True})
        if p == '/mcp':
            return self.mcp(me, req)
        if p == '/api/tokens':
            return self.token_new(me, req)
        if p.startswith('/api/tokens/') and p.endswith('/revoke'):
            return self.token_revoke(me, int(p.split('/')[3] or 0))
        if p == '/api/showcases':
            return self.sc_new(me, req)
        if p.startswith('/api/showcases/'):
            parts = p.split('/')
            return self.sc_edit(me, parts[3], parts[4] if len(parts) > 4 else '', req)
        if p == '/api/products':
            return self.product_new(me, req)
        if p.startswith('/api/products/'):
            return self.product_edit(me, int(p.rsplit('/', 1)[1] or 0), req)
        if p == '/api/users/reset':
            return self.admin_edit(me, int(req.get('user_id') or 0), {'reset': True})
        if p == '/api/admin/users':
            return self.admin_new(me, req)
        if p.startswith('/api/admin/users/'):
            return self.admin_edit(me, int(p.rsplit('/', 1)[1] or 0), req)
        if p == '/api/canvas':
            return self.save(me, req)
        if p.startswith('/api/revisions/') and p.endswith('/restore'):
            return self.restore(me, int(p.split('/')[3]))
        if p.startswith('/api/revisions/') and p.endswith('/revert'):
            return self.revert(me, int(p.split('/')[3]), req)
        if p == '/api/versions':
            return self.name_version(me, req)
        if p == '/api/project':
            return self.project_edit(me, req)
        if p == '/api/contexts':
            return self.context_new(me, req)
        if p == '/api/contexts/generate':
            return self.context_gen(me, req)
        if p == '/api/assistant':
            return self.assistant(me, req)
        if p == '/api/tasks':
            return self.task_new(me, req)
        if p.startswith('/api/tasks/'):
            return self.task_edit(me, int(p.rsplit('/', 1)[1]), req)
        if p == '/api/presence':
            return self.ping(me, req)
        if p in ('/v1/nodes', '/v1/screens', '/v1/edit-screen'):
            return self.ai(me, p, req)
        self._send(404, {'error': 'not found'})

    # ---- 展示码 ----
    def sc_url(self, sid):
        host = re.sub(r'[^A-Za-z0-9.:\-\[\]]', '', self.headers.get('Host') or '127.0.0.1')
        proto = 'https' if (self.headers.get('X-Forwarded-Proto') or '').lower() == 'https' else 'http'
        return f'{proto}://{host}{BASE}/s/{sid}'

    def sc_item(self, c, r):
        url = self.sc_url(r['id'])
        if url not in _sc_cache:
            _sc_cache[url] = qr_matrix(url)
        today = c.execute('select n from showcase_days where sid=? and day=?', (r['id'], sc_day())).fetchone()
        cfg = json.loads(r['cfg'] or '{}')
        return {'id': r['id'], 'name': r['name'], 'status': r['status'], 'ver': r['ver'] or 0, 'pub_at': r['pub_at'],
                'at': bj(r['pub_at'], '%m-%d %H:%M') if r['pub_at'] else '', 'cfg': cfg, 'dirty': bool(r['pub']) and r['pub'] != r['cfg'],
                'scans': r['scans'] or 0, 'today': today['n'] if today else 0, 'url': url, 'qr': _sc_cache[url],
                'by': uname(c, r['updated_by'] or r['created_by'])}

    def sc_new(self, me, req):
        with lock, db() as c:
            pr = product_row(c)
            if not pr or pr['kind'] not in SC_KINDS:
                return self._send(400, {'error': '这个产品还不能做展示码（目前只有 PISEN Next MVP）'})
            try:
                cfg = sc_clean(req.get('cfg'))
            except ValueError as e:
                return self._send(400, {'error': str(e)})
            name = sc_txt(req.get('name'), 30).replace('\n', ' ') or '展示码'
            for _ in range(20):
                sid = ''.join(secrets.choice('ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789') for _ in range(8))
                if not c.execute('select 1 from showcases where id=?', (sid,)).fetchone():
                    break
            now = time.time()
            c.execute('insert into showcases(id,pid,name,status,cfg,created_by,created,updated,updated_by) values(?,?,?,?,?,?,?,?,?)',
                      (sid, cur_pid(), name, 'draft', json.dumps(cfg, ensure_ascii=False), me['id'], now, now, me['id']))
            log(c, me['id'], 'project', f'新建了展示码「{name}」（草稿）')
            return self._send(200, self.sc_item(c, c.execute('select * from showcases where id=?', (sid,)).fetchone()))

    def sc_edit(self, me, sid, act, req):
        with lock, db() as c:
            r = c.execute('select * from showcases where id=? and pid=?', (sid, cur_pid())).fetchone()
            if not r:
                return self._send(404, {'error': '没有这个展示码'})
            now = time.time()
            if act == '':
                name = sc_txt(req.get('name', r['name']), 30).replace('\n', ' ') or r['name']
                try:
                    cfg = json.dumps(sc_clean(req['cfg']), ensure_ascii=False) if 'cfg' in req else r['cfg']
                except ValueError as e:
                    return self._send(400, {'error': str(e)})
                c.execute('update showcases set name=?,cfg=?,updated=?,updated_by=? where id=?', (name, cfg, now, me['id'], sid))
            elif act == 'publish':
                ver = (r['ver'] or 0) + 1
                c.execute("update showcases set pub=cfg,ver=?,pub_at=?,status='live',updated=?,updated_by=? where id=?", (ver, now, now, me['id'], sid))
                log(c, me['id'], 'project', f"{'发布' if ver == 1 else '更新'}了展示码「{r['name']}」第 {ver} 版：{self.sc_url(sid)}")
            elif act in ('off', 'on'):
                if not r['pub']:
                    return self._send(400, {'error': '还没发布过'})
                c.execute('update showcases set status=?,updated=?,updated_by=? where id=?', ('off' if act == 'off' else 'live', now, me['id'], sid))
                log(c, me['id'], 'project', f"{'停用' if act == 'off' else '重新启用'}了展示码「{r['name']}」")
            else:
                return self._send(404, {'error': 'not found'})
            return self._send(200, self.sc_item(c, c.execute('select * from showcases where id=?', (sid,)).fetchone()))

    def sc_file(self, rest, gate=None):
        """/proto = 原型本身（只留机身那一套由页面自己加样式），/a/<名字>.webp = 画面。gate：访客那边这个码有没有放互动原型。"""
        gz = 'gzip' in (self.headers.get('Accept-Encoding') or '')
        if rest == '/proto':
            if gate is False:
                return self._send(404, {'error': '这个展示码没放互动原型'})
            _, raw, z = sc_cached('proto', SC_PROTO, sc_proto_text)
            if not raw:
                return self._send(404, {'error': '服务器上没有原型文件'})
            return self._send(200, body=z if gz else raw, ctype='text/html; charset=utf-8', cache='public, max-age=600',
                              headers={'Content-Encoding': 'gzip', 'Vary': 'Accept-Encoding'} if gz else {'Vary': 'Accept-Encoding'})
        m = SC_ASSET.match(rest)
        f = m and SC_SHOTS / (m.group(1) + '.webp')
        if not f or not f.is_file():
            return self._send(404, {'error': 'not found'})
        return self._send(200, body=f.read_bytes(), ctype='image/webp', cache='public, max-age=86400')

    def showcase_public(self, p):
        parts = p.split('/')   # ['', 's', 码, …]
        sid = parts[2] if len(parts) > 2 else ''
        with db() as c:
            r = c.execute('select id,name,status,pub,ver,pub_at from showcases where id=?', (sid,)).fetchone() if SC_ID.match(sid) else None
        if not r or not r['pub']:
            return self.sc_page(404, {'status': 'gone'}, sid)
        pub = json.loads(r['pub'])
        if len(parts) > 3:
            if r['status'] != 'live':
                return self._send(404, {'error': 'not found'})
            return self.sc_file('/' + '/'.join(parts[3:]), gate=bool(pub.get('live')))
        if r['status'] != 'live':
            return self.sc_page(410, {'status': 'off'}, sid)
        ck = SimpleCookie(self.headers.get('Cookie') or '')
        seen = f'sv_{sid}' in ck
        if not seen:   # 30 分钟内同一个人反复打开只算一次；不记访客是谁
            with lock, db() as c:
                c.execute('update showcases set scans=ifnull(scans,0)+1 where id=?', (sid,))
                c.execute('insert into showcase_days(sid,day,n) values(?,?,1) on conflict(sid,day) do update set n=n+1', (sid, sc_day()))
        cfg = dict(pub, status='live', ver=r['ver'], at=bj(r['pub_at'], '%m-%d %H:%M'))
        hdr = {} if seen else {'Set-Cookie': f'sv_{sid}=1; Path={BASE}/s/{sid}; Max-Age=1800; HttpOnly; SameSite=Lax'}
        return self.sc_page(200, cfg, sid, hdr)

    def sc_page(self, code, cfg, sid, headers=None):
        _, raw, _z = sc_cached('page', SC_DIR / 'page.html', lambda t: t)
        if not raw:
            return self._send(code, body='展示页还没生成（先跑 build.py）'.encode('utf-8'), ctype='text/plain; charset=utf-8')
        kb = round(len(sc_cached('proto', SC_PROTO, sc_proto_text)[1]) / 1024)
        boot = {'cfg': cfg, 'assets': f'{BASE}/s/{sid}/a/', 'proto': f'{BASE}/s/{sid}/proto', 'protoKB': kb}
        title = (cfg.get('title') or 'PISEN Next') if cfg.get('status') == 'live' else 'PISEN Next'
        html = raw.decode('utf-8').replace('__TITLE__', title.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;'), 1)
        html = html.replace('__BOOT__', json.dumps(boot, ensure_ascii=False).replace('<', '\\u003c'), 1).encode('utf-8')
        h = {'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'SAMEORIGIN'} | (headers or {})
        if 'gzip' in (self.headers.get('Accept-Encoding') or ''):
            html = gzip.compress(html, 6)
            h |= {'Content-Encoding': 'gzip', 'Vary': 'Accept-Encoding'}
        return self._send(code, body=html, ctype='text/html; charset=utf-8', headers=h)

    # ---- 账号 ----
    def login(self, req):
        name = str(req.get('username') or '').strip()
        pw = str(req.get('password') or '')
        with db() as c:
            u = c.execute('select * from users where username=? or name=?', (name.lower(), name)).fetchone()
            ok = bool(u) and hmac.compare_digest(hash_pw(pw, u['salt'])[0], u['pw_hash'])
            if not ok:
                time.sleep(.6)
                return self._send(401, {'error': '账号或密码不对'})
            if u['disabled']:
                return self._send(403, {'error': '这个账号已停用，请联系管理员'})
            tok = secrets.token_urlsafe(32)
            c.execute('insert into sessions(token,user_id,created,last) values(?,?,?,?)', (tok, u['id'], time.time(), time.time()))
            log(c, u['id'], 'login', '登录')
        secure = '; Secure' if self.headers.get('X-Forwarded-Proto') == 'https' else ''
        return self._send(200, {'ok': True, 'must_change': bool(u['must_change'])},
                          headers={'Set-Cookie': f'{COOKIE}={tok}; Path={CK_PATH}; Max-Age={SESSION_DAYS * 86400}; HttpOnly; SameSite=Lax{secure}'})

    def password(self, me, req):
        old, new = str(req.get('old') or ''), str(req.get('new') or '')
        if len(new) < 8:
            return self._send(400, {'error': '新密码至少 8 位'})
        with db() as c:
            u = c.execute('select * from users where id=?', (me['id'],)).fetchone()
            if not hmac.compare_digest(hash_pw(old, u['salt'])[0], u['pw_hash']):
                return self._send(400, {'error': '原密码不对'})
            h, s = hash_pw(new)
            c.execute('update users set pw_hash=?, salt=?, must_change=0 where id=?', (h, s, me['id']))
            log(c, me['id'], 'account', '修改了密码')
        return self._send(200, {'ok': True})

    # ---- 后台：账号管理（只有管理员；每一步都记进动态，临时密码只回给这一次请求，不落盘、不进日志） ----
    def admin_new(self, me, req):
        if me['role'] != 'admin':
            return self._send(403, {'error': '只有管理员能新建账号'})
        username = str(req.get('username') or '').strip().lower()
        name = clean_name(req.get('name'))
        role = 'admin' if req.get('role') == 'admin' else 'member'
        if not re.fullmatch(r'[a-z][a-z0-9._-]{1,31}', username):
            return self._send(400, {'error': '登录名用小写字母开头，只用字母、数字和 . _ -，2–32 位（例如姓名拼音）'})
        if not name:
            return self._send(400, {'error': '写一个显示名（1–20 个字）'})
        pw = secrets.token_urlsafe(9)
        h, s = hash_pw(pw)
        with lock, db() as c:
            if c.execute('select 1 from users where username in (?,?) or name in (?,?)', (username, name.lower(), name, username)).fetchone():
                return self._send(409, {'error': '登录名或显示名和已有账号重了（登录时两者都能用，不能重复）'})
            uid = c.execute('insert into users(username,name,role,pw_hash,salt,must_change,created,disabled) values(?,?,?,?,?,1,?,0)',
                            (username, name, role, h, s, time.time())).lastrowid
            log(c, me['id'], 'account', f'新建账号 {name}（{username}）· {"管理员" if role == "admin" else "成员"}')
            u = next(x for x in admin_users(c) if x['id'] == uid)
        return self._send(200, {'user': u, 'temp': pw})

    def admin_edit(self, me, uid, req):
        if me['role'] != 'admin':
            return self._send(403, {'error': '只有管理员能改账号'})
        with lock, db() as c:
            u = c.execute('select * from users where id=?', (uid,)).fetchone()
            if not u:
                return self._send(404, {'error': '没有这个账号'})
            admins = c.execute("select count(*) from users where role='admin' and ifnull(disabled,0)=0").fetchone()[0]
            last_admin = u['role'] == 'admin' and not u['disabled'] and admins <= 1
            done, temp = [], None
            if 'name' in req:
                name = clean_name(req.get('name'))
                if not name:
                    return self._send(400, {'error': '显示名 1–20 个字'})
                if name != u['name']:
                    if c.execute('select 1 from users where id<>? and (name=? or username=?)', (uid, name, name.lower())).fetchone():
                        return self._send(409, {'error': '这个显示名已经有人用了'})
                    c.execute('update users set name=? where id=?', (name, uid)); done.append(f'显示名改为「{name}」')
            if 'role' in req:
                role = 'admin' if req.get('role') == 'admin' else 'member'
                if role != u['role']:
                    if uid == me['id']:
                        return self._send(400, {'error': '不能改自己的角色，请另一位管理员来改'})
                    if last_admin:
                        return self._send(400, {'error': '这是最后一位管理员，不能改成成员'})
                    c.execute('update users set role=? where id=?', (role, uid)); done.append('设为管理员' if role == 'admin' else '改为成员')
            if 'disabled' in req:
                dis = 1 if req.get('disabled') else 0
                if dis != (u['disabled'] or 0):
                    if uid == me['id']:
                        return self._send(400, {'error': '不能停用自己'})
                    if dis and last_admin:
                        return self._send(400, {'error': '这是最后一位管理员，不能停用'})
                    c.execute('update users set disabled=? where id=?', (dis, uid))
                    if dis:
                        c.execute('delete from sessions where user_id=?', (uid,))
                    done.append('停用（已下线，历史记录保留）' if dis else '重新启用')
            if req.get('reset'):
                if uid == me['id']:
                    return self._send(400, {'error': '自己的密码请在「修改密码」里改'})
                temp = secrets.token_urlsafe(9)
                h, s = hash_pw(temp)
                c.execute('update users set pw_hash=?, salt=?, must_change=1 where id=?', (h, s, uid))
                c.execute('delete from sessions where user_id=?', (uid,))
                done.append('重置了密码（对方下次登录要先改密码）')
            if req.get('logout') and uid != me['id']:
                n = c.execute('delete from sessions where user_id=?', (uid,)).rowcount
                done.append(f'让 TA 在所有设备上下线（{n} 个会话）')
            if not done:
                return self._send(400, {'error': '没有要改的'})
            name0 = c.execute('select name from users where id=?', (uid,)).fetchone()['name']
            log(c, me['id'], 'account', f'{name0}（{u["username"]}）：' + '；'.join(done))
            out = {'ok': True, 'user': next(x for x in admin_users(c) if x['id'] == uid), 'done': done}
        if temp:
            out['temp'] = temp
        return self._send(200, out)

    # ---- 画布：保存（三方合并）、恢复、命名版本 ----
    def save(self, me, req):
        data, base = req.get('data'), int(req.get('base') or 0)
        if not isinstance(data, dict) or not isinstance(data.get('items'), list):
            return self._send(400, {'error': '不是画布数据'})
        data = {'items': data['items'], 'links': data.get('links') or [], 'seed': int(data.get('seed') or 0)}
        baseline = req.get('reason') == 'baseline' and cur_pid() == 1   # 打开画布时自动并入新的原型基线（系统升级后画布跟着原型走）；只有磁吸背夹有原型基线
        pid_ = cur_pid()
        with lock, db() as c:
            h = head(c)
            merged = False
            if h and h['id'] != base:
                b = c.execute('select * from revisions where id=? and pid=?', (base, pid_)).fetchone()
                theirs = unpack(h)
                data = merge(unpack(b) or theirs, data, theirs) if b else merge(theirs, data, theirs)
                merged = True
            prev = unpack(h) if h else None
            if prev is not None and prev == data:
                return self._send(200, {'rev': h['id'], 'merged': merged, 'data': data if merged else None})
            summ = summarize(prev, data) if prev is not None else f'第一次保存（{len(data["items"])} 张卡）'
            now = time.time()
            # 每次保存都是一条不可变的修订（别人合并要靠它当基线）；「同一个人一段时间内的连续保存」只在展示时合成一条
            if baseline:
                msg = f"并入原型基线 v{data['seed']}" + (f"（系统版本 {REL['version']}）" if REL else '')
                rid = c.execute('insert into revisions(author_id,created,updated,kind,message,summary,data,agent,version,pid) values(?,?,?,?,?,?,?,?,?,?)',
                                (me['id'], now, now, 'baseline', msg, summ, pack_data(data), REL.get('agent') or agent(), REL.get('version'), pid_)).lastrowid
                log(c, me['id'], 'canvas', f'{msg}：{summ}')
                return self._send(200, {'rev': rid, 'merged': merged, 'data': data if merged else None})
            rid = c.execute('insert into revisions(author_id,created,updated,kind,message,summary,data,agent,pid) values(?,?,?,?,?,?,?,?,?)',
                            (me['id'], now, now, 'merge' if merged else 'auto', '', summ, pack_data(data), agent(), pid_)).lastrowid
            if prev is not None:
                same = h and h['author_id'] == me['id'] and h['kind'] in ('auto', 'merge') and now - h['created'] < GROUP_GAP and _ag(h) == agent()
                last = c.execute('select * from activity where pid=? order by id desc limit 1', (pid_,)).fetchone()
                if same and last and last['user_id'] == me['id'] and last['kind'] == 'canvas' and (last['agent'] or None) == agent():
                    g0 = group_start(c, rid)
                    c.execute('update activity set text=?, created=? where id=?', (summarize(unpack(g0), data) if g0 else summ, now, last['id']))
                else:
                    log(c, me['id'], 'canvas', summ)
        return self._send(200, {'rev': rid, 'merged': merged, 'data': data if merged else None})

    def restore(self, me, rid):
        with lock, db() as c:
            r = c.execute('select * from revisions where id=? and pid=?', (rid, cur_pid())).fetchone()
            if not r:
                return self._send(404, {'error': '没有这个版本'})
            data, h = unpack(r), head(c)
            data.pop('relayout', None)
            data['seed'] = max(int(data.get('seed') or 0), int((unpack(h) or {}).get('seed') or 0))   # 恢复旧内容，但不让画布再自动并一次基线
            summ = f'恢复到 #{rid}：' + summarize(unpack(h), data)
            new = c.execute('insert into revisions(author_id,created,updated,kind,message,summary,data,agent,pid) values(?,?,?,?,?,?,?,?,?)',
                            (me['id'], time.time(), time.time(), 'restore', f'恢复到 #{rid}', summ, pack_data(data), agent(), cur_pid())).lastrowid
            log(c, me['id'], 'version', f'把画布恢复到 #{rid}')
        return self._send(200, {'rev': new, 'data': data})

    def name_version(self, me, req):
        """大版本（scope=major，管理员存，整个项目的里程碑）和个人版本（scope=personal，谁都能存自己的节点）。"""
        msg = str(req.get('message') or '').strip()[:80]
        scope = 'personal' if req.get('scope') == 'personal' else 'major'
        if not msg:
            return self._send(400, {'error': '写一句这个版本是什么'})
        if scope == 'major' and me['role'] != 'admin':
            return self._send(403, {'error': '大版本由管理员存；你可以存个人版本'})
        base = str(req.get('base') or '').strip().lstrip('vV')
        if base and not re.fullmatch(r'\d{1,3}(\.\d{1,3}){0,2}', base):
            return self._send(400, {'error': '主版本号写成 3.0、3.1 这样'})
        with lock, db() as c:
            h = head(c)
            if not h:
                return self._send(400, {'error': '画布还没保存过'})
            ver = None
            if scope == 'major':
                if base:
                    pset(c, 'major_base', base)
                ver = major_version(c, base or pget(c, 'major_base') or '1.0')
            new = c.execute('insert into revisions(author_id,created,updated,kind,message,summary,data,agent,version,pid) values(?,?,?,?,?,?,?,?,?,?)',
                            (me['id'], time.time(), time.time(), 'named' if scope == 'major' else 'personal', msg,
                             '大版本' if scope == 'major' else '个人版本', h['data'], agent(), ver, cur_pid())).lastrowid
            log(c, me['id'], 'version', f'存了大版本 {ver}「{msg}」' if ver else f'存了个人版本「{msg}」')
        return self._send(200, {'rev': new, 'version': ver})

    def revert(self, me, last, req):
        first = int(req.get('first') or last)
        with lock, db() as c:
            r = revert_range(c, min(first, last), max(first, last))
            if not r:
                return self._send(404, {'error': '没有这个版本'})
            r['data']['seed'] = int((unpack(head(c)) or {}).get('seed') or 0)   # 撤回了基线同步也不会被自动并回来
            who = uname(c, r['author'])
            if not r['undone']:
                return self._send(409, {'error': '这次修改的内容之后都被改过了，没有能撤回的' if r['skipped'] else '这次修改已经撤回过了', 'skipped': r['skipped']})
            label = f'#{first}' if first == last else f'#{first}–{last}'
            summ = f'撤回 {who} 的 {label}：' + summarize(unpack(head(c)), r['data']) + (f'；{len(r["skipped"])} 张之后被改过、没动' if r['skipped'] else '')
            new = c.execute('insert into revisions(author_id,created,updated,kind,message,summary,data,agent,pid) values(?,?,?,?,?,?,?,?,?)',
                            (me['id'], time.time(), time.time(), 'revert', f'撤回 {who} 的 {label}', summ, pack_data(r['data']), agent(), cur_pid())).lastrowid
            log(c, me['id'], 'version', summ)
        return self._send(200, {'rev': new, 'data': r['data'], 'skipped': r['skipped'], 'summary': summ})

    # ---- AI 接入令牌：给 Claude Code 等外部 AI 用（MCP / 接口），只显示一次，随时停用 ----
    def token_new(self, me, req):
        if REQ.token:
            return self._send(403, {'error': '令牌不能再生成令牌，请在浏览器里登录后生成'})
        name = clean_agent(req.get('name')) or 'Claude Code'
        tok = 'bct_' + secrets.token_urlsafe(32)
        with db() as c:
            tid = c.execute('insert into tokens(user_id,name,hash,created) values(?,?,?,?)', (me['id'], name, hashlib.sha256(tok.encode('utf-8')).hexdigest(), time.time())).lastrowid
            log(c, me['id'], 'account', f'生成了 AI 接入令牌「{name}」')
        return self._send(200, {'id': tid, 'name': name, 'token': tok})

    def token_revoke(self, me, tid):
        with db() as c:
            t = c.execute('select * from tokens where id=?', (tid,)).fetchone()
            if not t or (t['user_id'] != me['id'] and me['role'] != 'admin'):
                return self._send(404, {'error': '没有这个令牌'})
            c.execute('update tokens set revoked=? where id=? and revoked is null', (time.time(), tid))
            log(c, me['id'], 'account', f"停用了 AI 接入令牌「{t['name']}」")
        return self._send(200, {'ok': True})

    # ---- MCP（借鉴 EasyDraw 的 MCP 接入）：外部 AI 直接读写画布、草图、任务；走 Streamable HTTP，POST /mcp ----
    def _call(self, fn, *a):
        self._capturing, self._cap = True, None
        try:
            fn(*a)
        finally:
            self._capturing = False
        return self._cap or (500, {'error': '没有返回'})

    def mcp(self, me, msg):
        if isinstance(msg, list):
            out = [r for r in (self._mcp_one(me, m) for m in msg) if r is not None]
            return self._send(200, out) if out else self._send(202, body=b'')
        r = self._mcp_one(me, msg)
        return self._send(200, r) if r is not None else self._send(202, body=b'')

    def _mcp_one(self, me, m):
        if not isinstance(m, dict) or m.get('jsonrpc') != '2.0':
            return {'jsonrpc': '2.0', 'id': None, 'error': {'code': -32600, 'message': 'Invalid Request'}}
        mid, method, params = m.get('id'), m.get('method'), m.get('params') or {}
        if mid is None or not method:
            return None   # 通知（initialized、cancelled）和客户端发来的回应：收下就行
        try:
            if method == 'initialize':
                ver = params.get('protocolVersion')
                res = {'protocolVersion': ver if ver in MCP_VERSIONS else MCP_VERSIONS[0], 'capabilities': {'tools': {'listChanged': False}},
                       'serverInfo': {'name': 'backclip-collab', 'version': REL.get('version') or 'dev'}, 'instructions': MCP_GUIDE}
            elif method == 'ping':
                res = {}
            elif method == 'tools/list':
                res = {'tools': MCP_TOOLS}
            elif method == 'tools/call':
                res = self._mcp_tool(me, str(params.get('name') or ''), params.get('arguments') or {})
            elif method in ('resources/list', 'prompts/list'):
                res = {method.split('/')[0]: []}
            else:
                return {'jsonrpc': '2.0', 'id': mid, 'error': {'code': -32601, 'message': f'没有这个方法：{method}'}}
            return {'jsonrpc': '2.0', 'id': mid, 'result': res}
        except Exception as e:
            return {'jsonrpc': '2.0', 'id': mid, 'error': {'code': -32603, 'message': str(e)[:300]}}

    def _mcp_tool(self, me, name, a):
        def ok(obj):
            return {'content': [{'type': 'text', 'text': json.dumps(obj, ensure_ascii=False, indent=1)}]}
        def bad(msg):
            return {'content': [{'type': 'text', 'text': msg}], 'isError': True}
        if a.get('product') is not None:
            try:
                pid = int(a['product'])
            except (TypeError, ValueError):
                return bad('product 要填产品 id（数字），先调 list_products 看')
            with db() as c:
                if not product_row(c, pid):
                    return bad(f'没有 {pid} 号产品，先调 list_products 看')
            REQ.pid = pid
        if me['must_change']:
            return bad('这个账号还没改初始密码，先在浏览器里登录改掉')
        with db() as c:
            h = head(c)
            data = unpack(h) if h else {'items': [], 'links': [], 'seed': 0}
            pj = project_info(c)
        rev = h['id'] if h else 0
        if name == 'get_status':
            with db() as c:
                plist = [{'id': x['id'], 'name': x['name'], 'kind': x['kind']} for x in products_list(c)]
            items = data.get('items', [])
            return ok({'user': me['name'], 'agent': agent(), 'product': {'id': cur_pid(), 'name': pj['name'], 'kind': pj['kind'], 'goal': pj['goal']},
                       'products': plist, 'canvas': {'rev': rev, 'cards': sum(1 for x in items if x.get('type') in TREE_TYPES), 'sketches': sum(1 for x in items if x.get('type') == 'sketch'),
                                                     'screens': sum(1 for x in items if x.get('type') == 'screen'), 'links': len(data.get('links', []))},
                       'next': '先 get_outline 看结构，再用 apply_operations 改；改完让用户在浏览器里看（5 秒内自动同步）'})
        if name == 'list_products':
            with db() as c:
                return ok({'products': [{k: x[k] for k in ('id', 'name', 'kind', 'cards', 'screens', 'tasks', 'open')} for x in products_list(c)], 'current': cur_pid()})
        if name == 'get_outline':
            return ok({'product': {'id': cur_pid(), 'name': pj['name']}, 'rev': rev, 'items': [outline_row(x) for x in data.get('items', [])],
                       'links': [{k: l.get(k) for k in ('id', 'from', 'to', 'label') if l.get(k)} for l in data.get('links', [])]})
        if name == 'get_items':
            want = set(map(str, a.get('ids') or []))
            found = [x for x in data.get('items', []) if x.get('id') in want]
            return ok({'rev': rev, 'items': found, 'missing': sorted(want - {x.get('id') for x in found})})
        if name in ('apply_operations', 'create_sketch'):
            ops = a.get('operations') if name == 'apply_operations' else [{'op': 'create', 'ref': 'sketch', 'item': {
                'type': 'sketch', 'title': a.get('title') or '新草图', 'for': a.get('for'), 'dev': a.get('device'), 'w': a.get('width'), 'h': a.get('height'), 'els': a.get('elements') or []}}]
            if not isinstance(ops, list) or not ops:
                return bad('operations 要是一个非空数组')
            try:
                new, created, done = apply_ops(data, ops, agent() or 'AI', pj['kind'])
            except ValueError as e:
                return bad(f'没改：{e}')
            code, out = self._call(self.save, me, {'base': rev, 'data': new, 'reason': ''})
            if code != 200:
                return bad(f"没保存上：{(out or {}).get('error', code)}")
            res = {'rev': out['rev'], 'done': done, 'created': created,
                   'note': '新卡片的位置由画布排：浏览器里开着画布时 5 秒内出现并自动排好；一次只改一件事，改完请用户看一眼'}
            if a.get('base_rev') and int(a['base_rev']) != rev:
                res['warning'] = f"你读的是 #{a['base_rev']}，之后画布被改到 #{rev}；这次的修改叠加在最新版上。改的如果是同一张卡，先 get_items 重读一下"
            return ok(res)
        if name == 'list_tasks':
            with db() as c:
                ts = task_rows(c)
            st = a.get('status')
            return ok({'tasks': [{k: t[k] for k in ('id', 'title', 'status', 'priority', 'assignee', 'acceptor', 'start', 'due', 'node_id', 'note')} for t in ts if not st or t['status'] == st]})
        if name in ('create_task', 'update_task'):
            req = {k: a[k] for k in ('title', 'status', 'priority', 'due', 'start', 'node_id', 'note', 'comment', 'action', 'why') if k in a}
            if a.get('assignee'):
                with db() as c:
                    u = c.execute('select id from users where username=? or name=?', (str(a['assignee']).lower(), str(a['assignee']))).fetchone()
                if not u:
                    return bad(f"没有叫「{a['assignee']}」的成员")
                req['assignee_id'] = u['id']
            code, out = self._call(self.task_new, me, req) if name == 'create_task' else self._call(self.task_edit, me, int(a.get('id') or 0), req)
            return ok(out) if code == 200 else bad((out or {}).get('error', f'失败 {code}'))
        if name == 'save_version':
            code, out = self._call(self.name_version, me, {'scope': 'personal', 'message': a.get('message') or '经 AI 修改前'})
            return ok(out) if code == 200 else bad((out or {}).get('error', f'失败 {code}'))
        return bad(f'没有这个工具：{name}')

    # ---- 多产品：新建（空白 / 复制某个产品的骨架 / 导入模板或产品包）、改名、归档 ----
    def product_new(self, me, req):
        name = ''.join(ch for ch in str(req.get('name') or '') if ch.isprintable() and ch not in '<>"\'&').strip()[:40]
        if not name:
            return self._send(400, {'error': '给新产品起个名字'})
        goal, brief = str(req.get('goal') or '').strip()[:200], str(req.get('brief') or '').strip()[:200]
        src = req.get('source') if isinstance(req.get('source'), dict) else {'type': 'blank'}
        kind, from_pid = src.get('type'), None
        try:
            if kind == 'clone':
                from_pid = int(src.get('pid') or 0)
                with db() as c:
                    if not product_row(c, from_pid):
                        return self._send(404, {'error': '要复制的产品不存在'})
                    opts = {k: bool((src.get('opts') or {}).get(k)) for k in ('screens', 'notes', 'free', 'content', 'eval', 'tasks', 'goal')}
                    opts['token'] = str((src.get('opts') or {}).get('token') or '')[:40]
                    pkg = parse_package(export_product(c, from_pid, 'template', opts))
                    label = f"复制「{project_info(c, from_pid)['name']}」的骨架"
            elif kind == 'file':
                pkg = parse_package(src.get('data'))
                label = {'package': '导入产品包', 'template': '用模板', 'canvas': '导入画布 JSON'}[pkg['kind']] + (
                    f"「{pkg['template']['name']}」" if pkg['kind'] == 'template' and pkg['template'] and pkg['template'].get('name') else '')
            else:
                kind, pkg, label = 'blank', {'kind': 'template', 'canvas': blank_canvas(), 'project': {}, 'tasks': [], 'template': None}, '空白框架'
        except ValueError as e:
            return self._send(400, {'error': str(e)})
        canvas = instantiate(pkg, name, brief)
        pj = pkg.get('project') or {}
        proto = req.get('proto') if req.get('proto') in PROTOS else pkg.get('proto')
        if proto:
            label += ' · 带 ' + PROTOS[proto]
        fill = lambda s: str(s or '').replace(TOKEN, name)
        now = time.time()
        with lock, db() as c:
            pid = c.execute('insert into products(name,kind,created,created_by,archived,source) values(?,?,?,?,0,?)',
                            (name, proto or 'generic', now, me['id'], json.dumps({'type': kind, 'from': from_pid, 'label': label, 'proto': proto}, ensure_ascii=False))).lastrowid
            REQ.pid = pid
            pset(c, 'name', name)
            pset(c, 'goal', goal or fill(pj.get('goal'))[:200])
            if pkg['kind'] == 'package':
                for k in ('start', 'end'):
                    if pj.get(k):
                        pset(c, k, str(pj[k])[:20])
            cards = sum(1 for x in canvas['items'] if x.get('type') in ('node', 'free', 'principle', 'decision'))
            c.execute('insert into revisions(author_id,created,updated,kind,message,summary,data,agent,pid) values(?,?,?,?,?,?,?,?,?)',
                      (me['id'], now, now, 'import', f'新建产品：{label}', f'{len(canvas["items"])} 张卡片（功能卡 {cards}）', pack_data(canvas), agent(), pid))
            ids = {r['username']: r['id'] for r in c.execute('select id,username from users')}
            ok_nodes = {x.get('id') for x in canvas['items']}
            n = 0
            for t in pkg['tasks'][:2000]:
                full = pkg['kind'] == 'package'
                st = t.get('status') if full and t.get('status') in STATUS else 'todo'
                tid = c.execute('insert into tasks(title,status,assignee_id,due,start,priority,node_id,note,accept_by,created_by,created,updated,rework,done_at,pid) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                                (fill(t.get('title'))[:120], st, (ids.get(t.get('assignee')) if full else None) or me['id'],
                                 str(t.get('due') or '')[:10] or None if full else None, str(t.get('start') or '')[:10] or None if full else None,
                                 t.get('priority') if t.get('priority') in PRI else 'P1', t.get('node_id') if t.get('node_id') in ok_nodes else None,
                                 fill(t.get('note'))[:4000], ids.get(t.get('accept_by')) if full else None, (ids.get(t.get('created_by')) if full else None) or me['id'],
                                 now, now, int(t.get('rework') or 0) if full else 0, now if st == 'done' else None, pid)).lastrowid
                tlog(c, tid, me['id'], 'create', f'随产品一起建好（{label}）')
                n += 1
            log(c, me['id'], 'project', f'新建产品「{name}」：{label}，{len(canvas["items"])} 张卡片' + (f'，{n} 个任务' if n else ''), pid)
            if from_pid:
                log(c, me['id'], 'project', f'用这个产品的骨架新建了「{name}」', from_pid)
        return self._send(200, {'id': pid, 'name': name, 'cards': len(canvas['items']), 'tasks': n})

    def product_edit(self, me, xp, req):
        if me['role'] != 'admin':
            return self._send(403, {'error': '改名和归档由管理员操作'})
        with lock, db() as c:
            pr = product_row(c, xp)
            if not pr:
                return self._send(404, {'error': '没有这个产品'})
            done = []
            if str(req.get('name') or '').strip():
                nm = ''.join(ch for ch in str(req['name']) if ch.isprintable() and ch not in '<>"\'&').strip()[:40]
                c.execute('update products set name=? where id=?', (nm, xp)); pset(c, 'name', nm, xp); done.append(f'改名为「{nm}」')
            if 'archived' in req:
                a = 1 if req.get('archived') else 0
                if a and xp == 1:
                    return self._send(400, {'error': '1 号产品不能归档'})
                c.execute('update products set archived=? where id=?', (a, xp)); done.append('归档（数据都留着，可以再恢复）' if a else '取消归档')
            if not done:
                return self._send(400, {'error': '没有要改的'})
            log(c, me['id'], 'project', '产品' + '；'.join(done), xp)
        return self._send(200, {'ok': True})

    # ---- 项目管理：项目周期 ----
    def project_edit(self, me, req):
        if me['role'] != 'admin':
            return self._send(403, {'error': '项目周期由管理员设置'})
        with db() as c:
            for k in ('name', 'start', 'end', 'goal'):
                if k in req:
                    pset(c, k, str(req[k] or '')[:200])
            if str(req.get('name') or '').strip():
                c.execute('update products set name=? where id=?', (str(req['name']).strip()[:200], cur_pid()))
            pj = project_info(c)
            log(c, me['id'], 'project', f"把项目周期设为 {pj['start'] or '?'} → {pj['end'] or '?'}")
        return self._send(200, pj)

    # ---- 项目管理：任务（流转、验收、派转、软删除可撤销） ----
    def task_new(self, me, req):
        title = str(req.get('title') or '').strip()[:120]
        if not title:
            return self._send(400, {'error': '任务要有标题'})
        st = req.get('status') if req.get('status') in ('todo', 'doing') else 'todo'
        with db() as c:
            tid = c.execute('insert into tasks(title,status,assignee_id,due,start,priority,node_id,note,accept_by,created_by,created,updated,pid) values(?,?,?,?,?,?,?,?,?,?,?,?,?)',
                            (title, st, req.get('assignee_id') or me['id'], req.get('due') or None, req.get('start') or None,
                             req.get('priority') if req.get('priority') in PRI else 'P1', req.get('node_id') or None,
                             str(req.get('note') or '')[:4000], req.get('accept_by') or None, me['id'], time.time(), time.time(), cur_pid())).lastrowid
            who = uname(c, req.get('assignee_id') or me['id'])
            tlog(c, tid, me['id'], 'create', f'新建任务，交给 {who}')
            log(c, me['id'], 'task', f'新建任务 #{tid}「{title}」→ {who}')
            return self._send(200, {'id': tid, 'task': task_rows(c, tid)[0]})

    def task_edit(self, me, tid, req):
        with db() as c:
            t = c.execute('select * from tasks where id=? and pid=?', (tid, cur_pid())).fetchone()
            if not t:
                return self._send(404, {'error': '没有这个任务'})
            now, name = time.time(), f'#{tid}「{t["title"]}」'
            if req.get('undelete'):
                c.execute('update tasks set deleted_at=null, updated=? where id=?', (now, tid))
                tlog(c, tid, me['id'], 'restore', '撤销删除')
                log(c, me['id'], 'task', f'撤销删除 {name}')
                return self._send(200, {'ok': True})
            if t['deleted_at']:
                return self._send(404, {'error': '这个任务已删除'})
            if req.get('delete'):
                c.execute('update tasks set deleted_at=?, updated=? where id=?', (now, now, tid))
                tlog(c, tid, me['id'], 'delete', '删除')
                log(c, me['id'], 'task', f'删除任务 {name}')
                return self._send(200, {'ok': True})
            if req.get('comment'):
                tlog(c, tid, me['id'], 'comment', str(req['comment']).strip()[:2000])
                c.execute('update tasks set updated=? where id=?', (now, tid))
                return self._send(200, {'ok': True, 'task': task_rows(c, tid)[0]})
            act = req.get('action')
            if act in ('accept', 'reject'):
                if t['status'] != 'review':
                    return self._send(400, {'error': '只有「待验收」的任务能验收'})
                if not can_accept(me, t):
                    return self._send(403, {'error': f"这个任务由 {uname(c, t['accept_by'] or t['created_by'])} 验收"})
                note = str(req.get('note') or '').strip()[:1000]
                if act == 'accept':
                    c.execute("update tasks set status='done', done_at=?, updated=? where id=?", (now, now, tid))
                    tlog(c, tid, me['id'], 'accept', '验收通过' + (f'：{note}' if note else ''))
                    log(c, me['id'], 'task', f'验收通过 {name}')
                else:
                    if not note:
                        return self._send(400, {'error': '打回要写一句原因'})
                    c.execute("update tasks set status='doing', rework=ifnull(rework,0)+1, updated=? where id=?", (now, tid))
                    tlog(c, tid, me['id'], 'reject', f'验收不通过，打回：{note}')
                    log(c, me['id'], 'task', f'打回 {name}：{note}')
                return self._send(200, {'ok': True, 'task': task_rows(c, tid)[0]})
            f = {k: req[k] for k in ('title', 'status', 'assignee_id', 'due', 'start', 'priority', 'node_id', 'note', 'accept_by') if k in req}
            if not f:
                return self._send(400, {'error': '没有要改的'})
            if 'status' in f:
                if f['status'] not in STATUS:
                    return self._send(400, {'error': '没有这个状态'})
                if f['status'] == 'done' and t['status'] != 'done':
                    return self._send(400, {'error': '要先提交「待验收」，由验收人验收通过'})
            if 'priority' in f and f['priority'] not in PRI:
                f['priority'] = 'P1'
            for k in ('assignee_id', 'accept_by'):
                if k in f:
                    f[k] = int(f[k]) if f[k] else None
            for k in ('due', 'start', 'node_id'):
                if k in f:
                    f[k] = f[k] or None
            if f.get('start') and (f.get('due') or t['due']) and f['start'] > (f.get('due') or t['due']):
                return self._send(400, {'error': '开始日期不能晚于截止日期'})
            c.execute(f'update tasks set {", ".join(k + "=?" for k in f)}, updated=? where id=?', (*f.values(), now, tid))
            if 'status' in f and f['status'] != t['status']:
                tlog(c, tid, me['id'], 'status', f"{STATUS.get(t['status'], t['status'])} → {STATUS[f['status']]}")
                log(c, me['id'], 'task', f"把 {name} 改成{STATUS[f['status']]}")
            if 'assignee_id' in f and f['assignee_id'] != t['assignee_id']:
                why = str(req.get('why') or '').strip()[:300]
                tlog(c, tid, me['id'], 'assign', f"派转：{uname(c, t['assignee_id'])} → {uname(c, f['assignee_id'])}" + (f'（{why}）' if why else ''))
                log(c, me['id'], 'task', f"把 {name} 派给 {uname(c, f['assignee_id'])}")
            if 'accept_by' in f and f['accept_by'] != t['accept_by']:
                tlog(c, tid, me['id'], 'edit', f"验收人改为 {uname(c, f['accept_by'])}")
            if ('start' in f or 'due' in f) and (f.get('start', t['start']) != t['start'] or f.get('due', t['due']) != t['due']):
                tlog(c, tid, me['id'], 'plan', f"排期 {f.get('start', t['start']) or '?'} → {f.get('due', t['due']) or '?'}")
            other = [k for k in f if k in ('title', 'priority', 'note', 'node_id')]
            if other:
                tlog(c, tid, me['id'], 'edit', '修改了' + '、'.join({'title': '标题', 'priority': '优先级', 'note': '描述', 'node_id': '关联画布卡'}[k] for k in other))
            return self._send(200, {'ok': True, 'task': task_rows(c, tid)[0]})

    # ---- 上下文沉淀与项目助手（AI 可选，没配也能用规则整理） ----
    def context_new(self, me, req):
        text = str(req.get('text') or '').strip()[:4000]
        if not text:
            return self._send(400, {'error': '写点内容'})
        uid = int(req.get('user_id') or 0) or None
        data = {'summary': text, 'done': [], 'doing': [], 'decisions': [], 'risks': [], 'next': []}
        with db() as c:
            xid = c.execute('insert into contexts(user_id,author_id,created,days,source,data,pid) values(?,?,?,?,?,?,?)',
                            (uid, me['id'], time.time(), 0, 'manual', json.dumps(data, ensure_ascii=False), cur_pid())).lastrowid
            log(c, me['id'], 'context', f"记了一条{'「' + uname(c, uid) + '」的' if uid else '项目'}上下文")
        return self._send(200, {'id': xid})

    def context_gen(self, me, req):
        uid = int(req.get('user_id') or 0) or None
        days = max(1, min(30, int(req.get('days') or 7)))
        with db() as c:
            steps, tasks = replay_steps(c, uid, days, 200), task_rows(c)
            who = uname(c, uid) if uid else '整个项目'
            digest = project_digest(c)
            sysmsg = pm_system(c)
        source = 'rule'
        if ai_proxy and ai_proxy.client:
            user = (f"{digest}\n\n请为「{who}」做一次最近 {days} 天的上下文沉淀，给以后接手的人看。"
                    f"下面是{'TA' if uid else '大家'}的逐条操作记录（旧→新）：\n" + ('\n'.join(step_line(s) for s in steps) or '（没有记录）') +
                    '\n\nsummary 用两三句话说清这段时间在推进什么、到哪一步了；done 已完成的事；doing 正在做的；decisions 做出的决定或定下的口径；'
                    'risks 风险、卡点、逾期；next 接下来该做的。每条一句话，带任务编号或卡片名。没有就给空数组。')
            try:
                data, _ = ai_proxy.ask(sysmsg, user, CTX_SCHEMA, 4000)
                source = 'ai'
            except Exception as e:
                print('上下文沉淀 AI 失败，改用规则：', e, flush=True)
                data = context_fallback(steps, tasks, uid)
        else:
            data = context_fallback(steps, tasks, uid)
        data = {k: data.get(k) or ([] if k != 'summary' else '') for k in CTX_SCHEMA['required']}
        with db() as c:
            xid = c.execute('insert into contexts(user_id,author_id,created,days,source,data,pid) values(?,?,?,?,?,?,?)',
                            (uid, me['id'], time.time(), days, source, json.dumps(data, ensure_ascii=False), cur_pid())).lastrowid
            log(c, me['id'], 'context', f'沉淀了「{who}」最近 {days} 天的上下文')
        return self._send(200, {'id': xid, 'data': data, 'source': source})

    def assistant(self, me, req):
        q = str(req.get('question') or '').strip()[:1500]
        if not q:
            return self._send(400, {'error': '想问什么？'})
        if not (ai_proxy and ai_proxy.client):
            return self._send(503, {'error': f"服务器上还没配 {ai_proxy.KEY_ENV if ai_proxy else 'AI 密钥'}，项目助手用不了"})
        with db() as c:
            digest = project_digest(c, me)
            sysmsg = pm_system(c)
        hist = [h for h in (req.get('history') or [])[-6:] if isinstance(h, dict)]
        convo = '\n'.join(f"问：{str(h.get('q', ''))[:500]}\n答：{str(h.get('a', ''))[:1200]}" for h in hist)
        user = (f"{digest}\n\n" + (f"之前的对话：\n{convo}\n\n" if convo else '') + f"{me['name']} 现在问：{q}\n\n"
                '用 answer 回答（可以分行、用「- 」列点，不超过 300 字）；suggest 给 0–3 个 TA 接下来可能想问的短问题。')
        try:
            data, resp = ai_proxy.ask(sysmsg, user, {'type': 'object', 'properties': {'answer': {'type': 'string'}, 'suggest': {'type': 'array', 'items': {'type': 'string'}}},
                                                        'required': ['answer', 'suggest'], 'additionalProperties': False}, 3000)
        except Exception as e:
            code, obj = ai_proxy.error_reply(e)
            return self._send(code if code != 500 else 502, obj)
        return self._send(200, {'answer': data.get('answer', ''), 'suggest': (data.get('suggest') or [])[:3], 'model': getattr(resp, 'model', '')})

    # ---- 在线与跟随 ----
    def ping(self, me, req):
        now = time.time()
        with lock:
            presence[me['id']] = {'id': me['id'], 'name': me['name'], 'tab': str(req.get('tab') or ''), 'scene': str(req.get('scene') or ''),
                                  'scene_at': req.get('scene_at') or 0, 'at': now, 'pid': cur_pid()}
            online = [v for v in presence.values() if now - v['at'] < 25 and v.get('pid', 1) == cur_pid()]
        return self._send(200, {'online': online, 'rev': self._head_rev()})

    def _head_rev(self):
        with db() as c:
            r = c.execute('select id from revisions where pid=? order by id desc limit 1', (cur_pid(),)).fetchone()
        return r['id'] if r else 0

    # ---- AI（Claude 或 DeepSeek，见 ai_proxy.AI_PROVIDER） ----
    def ai(self, me, p, req):
        if not (ai_proxy and ai_proxy.client):
            return self._send(503, {'error': f"服务器上还没配 {ai_proxy.KEY_ENV if ai_proxy else 'AI 密钥'}"})
        fn = {'/v1/nodes': ai_proxy.generate, '/v1/screens': ai_proxy.gen_screens, '/v1/edit-screen': ai_proxy.edit_screen}[p]
        try:
            if p == '/v1/nodes':
                with db() as c:
                    out = fn(req, system=node_system(c))
            else:
                out = fn(req)
        except Exception as e:  # 两家的错误都由 ai_proxy 翻成中文
            code, obj = ai_proxy.error_reply(e)
            return self._send(code if code != 500 else 502, obj)
        with db() as c:
            log(c, me['id'], 'ai', {'/v1/nodes': '用 AI 生成了节点', '/v1/screens': '用 AI 画了界面', '/v1/edit-screen': '用 AI 改了一屏'}[p])
        return self._send(200, out)


if __name__ == '__main__':
    init()
    prune()
    print(f'协作服务：http://0.0.0.0:{PORT}{BASE}/ · 数据 {DATA} · AI {(ai_proxy.NAME + ' ' + ai_proxy.MODEL) if ai_proxy and ai_proxy.client else "未配置"}', flush=True)
    ThreadingHTTPServer(('0.0.0.0', PORT), H).serve_forever()
