"""One Context per sidecar: the data root, the repository root, the store, and state shared by method modules."""
import threading

import paths
import store
from protocol import ServiceError


class Context:
    def __init__(self, home=None):
        self.repo = paths.REPO_ROOT
        self.home = paths.data_root(home)
        self.sessions_dir = self.home / 'sessions'
        self.store = store.Store(self.home / 'prd-studio.db')
        self.pending_decisions = {}      # instruction_id -> (session_id, instruction), shown by decision.preview
        self.env_lock = threading.Lock()  # held while os.environ is changed around an in-process agent call
        self.on_close = []  # called before the store closes (runs.py detaches its watchers; the run goes on)

    def session_dir(self, session_id):
        """The session's folder. The id is checked first, so it can never become a path fragment."""
        if not isinstance(session_id, str) or not paths.SESSION_ID_RX.fullmatch(session_id):
            raise ServiceError('bad_session', 'That is not a PRD Studio session id.')
        d = self.sessions_dir / session_id
        if not paths.within(self.sessions_dir, d):
            raise ServiceError('bad_session', 'That session folder is outside PRD Studio\'s own folder.')
        return d

    def close(self):
        for fn in self.on_close:
            fn()
        self.store.close()
