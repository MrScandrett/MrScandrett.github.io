// Rating and bug notes on a showcase project's page. They stay in the visitor's own browser: nothing is sent.
const LOCAL_STORAGE_KEY = 'classroom_os_showcase_feedback';
const YOU = 'You (Guest)';

function readStore() {
  try {
    const store = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY));
    return store && typeof store === 'object' && !Array.isArray(store) ? store : {};
  } catch (e) {
    console.error('Could not read from localStorage', e);
    return {};
  }
}

/** Only what this visitor left. Older versions also saved made-up likes and comments; those are dropped. */
function own(saved) {
  const history = (Array.isArray(saved?.history) ? saved.history : []).filter((item) => item?.student === YOU);
  const count = (type) => history.filter((item) => item.type === type).length;
  return { likes: count('like'), bugs: count('bug'), history };
}

function writeStore(store) {
  const kept = Object.entries(store).map(([id, saved]) => [id, own(saved)]).filter(([, saved]) => saved.history.length);
  try {
    if (kept.length) localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(Object.fromEntries(kept)));
    else localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch (e) {
    console.error('Could not write to localStorage', e);
  }
}

export function getFeedback(projectId) {
  const store = readStore();
  if (Object.keys(store).length) writeStore(store);
  return own(store[projectId]);
}

export function addFeedback(projectId, type, comment) {
  const store = readStore();
  const { history } = own(store[projectId]);
  store[projectId] = own({ history: [{ student: YOU, type, comment, timestamp: new Date().toISOString() }, ...history] });
  writeStore(store);
  return store[projectId];
}

export function renderFeedbackWidget(container, projectId) {
  if (!container) return;
  
  const data = getFeedback(projectId);
  
  container.innerHTML = `
    <div class="feedback-widget">
      <h3 class="feedback-title">Your feedback</h3>
      <p>Saved only in this browser. To share it, tell the student or Mr. Scandrett.</p>
      
      <div class="feedback-stats">
        <div class="stat-pill like-pill">
          <span class="stat-icon">👍</span>
          <span class="stat-count" id="fb-likes-count">${data.likes}</span> Cool Build
        </div>
        <div class="stat-pill bug-pill">
          <span class="stat-icon">❌</span>
          <span class="stat-count" id="fb-bugs-count">${data.bugs}</span> Bugs
        </div>
      </div>

      <div class="feedback-actions">
        <button type="button" class="fb-action-btn like-btn" id="fb-like-trigger">
          👍 Cool Build
        </button>
        <button type="button" class="fb-action-btn bug-btn" id="fb-bug-trigger">
          ❌ Found a Bug
        </button>
      </div>

      <!-- Selection panel -->
      <div class="feedback-panel" id="fb-selection-panel" hidden>
        <h4 class="panel-heading" id="fb-panel-title">Choose Feedback</h4>
        <div class="comment-chips" id="fb-comment-chips"></div>
        <div class="panel-actions">
          <button type="button" class="panel-btn submit-btn" id="fb-submit-comment" disabled>Save</button>
          <button type="button" class="panel-btn cancel-btn" id="fb-cancel-comment">Cancel</button>
        </div>
      </div>

      <div class="feedback-history">
        <h4>What you’ve said</h4>
        <ul class="activity-list" id="fb-activity-list">
        </ul>
      </div>
    </div>
  `;

  const likesCountEl = container.querySelector('#fb-likes-count');
  const bugsCountEl = container.querySelector('#fb-bugs-count');
  const likeTrigger = container.querySelector('#fb-like-trigger');
  const bugTrigger = container.querySelector('#fb-bug-trigger');
  const selectionPanel = container.querySelector('#fb-selection-panel');
  const panelTitle = container.querySelector('#fb-panel-title');
  const commentChips = container.querySelector('#fb-comment-chips');
  const submitBtn = container.querySelector('#fb-submit-comment');
  const cancelBtn = container.querySelector('#fb-cancel-comment');
  const activityList = container.querySelector('#fb-activity-list');

  let currentType = null;
  let selectedComment = null;

  const goodComments = [
    "Awesome gameplay!",
    "Great graphics and art!",
    "Super smooth controls!",
    "Very creative idea!",
    "I could play this all day!",
    "Love the theme and music!",
    "Great work on this project!"
  ];
  
  const bugComments = [
    "Game gets stuck or frozen.",
    "Controls are a bit unresponsive.",
    "Objects clip through walls.",
    "Needs clearer instructions.",
    "Audio didn't load.",
    "Minor graphics bug in level 1."
  ];

  function renderHistory(history) {
    activityList.innerHTML = '';
    if (history.length === 0) {
      activityList.innerHTML = '<li class="activity-item" style="opacity: 0.6; text-align: center;">Nothing yet.</li>';
      return;
    }
    history.forEach(item => {
      const li = document.createElement('li');
      li.className = 'activity-item';
      
      const timeStr = new Date(item.timestamp).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      
      const icon = item.type === "like" ? "👍" : "❌";
      const iconClass = item.type === "like" ? "activity-student" : "activity-time";
      
      li.innerHTML = `
        <div class="activity-header">
          <span class="activity-student">${item.student} ${icon}</span>
          <span class="activity-time">${timeStr}</span>
        </div>
        <div class="activity-comment">${item.comment}</div>
      `;
      activityList.appendChild(li);
    });
  }

  function showPanel(type) {
    currentType = type;
    selectedComment = null;
    submitBtn.disabled = true;
    
    selectionPanel.hidden = false;
    panelTitle.textContent = type === "like" ? "Thumbs Up Comments" : "Bug / Constructive Criticisms";
    
    const comments = type === "like" ? goodComments : bugComments;
    commentChips.innerHTML = '';
    
    comments.forEach(comment => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'comment-chip';
      btn.textContent = comment;
      
      btn.addEventListener('click', () => {
        commentChips.querySelectorAll('.comment-chip').forEach(c => c.classList.remove('selected'));
        btn.classList.add('selected');
        selectedComment = comment;
        submitBtn.disabled = false;
      });
      
      commentChips.appendChild(btn);
    });

    selectionPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function hidePanel() {
    selectionPanel.hidden = true;
    currentType = null;
    selectedComment = null;
  }

  likeTrigger.addEventListener('click', () => showPanel("like"));
  bugTrigger.addEventListener('click', () => showPanel("bug"));
  cancelBtn.addEventListener('click', hidePanel);

  submitBtn.addEventListener('click', () => {
    if (!currentType || !selectedComment) return;
    const newData = addFeedback(projectId, currentType, selectedComment);
    
    likesCountEl.textContent = newData.likes;
    bugsCountEl.textContent = newData.bugs;
    renderHistory(newData.history);
    
    hidePanel();
  });

  renderHistory(data.history);
}
