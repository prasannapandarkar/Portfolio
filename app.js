import { firebaseConfig, OWNER_EMAIL, GITHUB_USER } from "./firebase-config.js";

const $ = id => document.getElementById(id);
let data = {
  name: "Prasanna Pandarkar",
  intro: "I build practical software, learn new technologies, and turn ideas into working projects.",
  about: "I'm a computer science student interested in software development, programming, compiler design, and modern technology. I enjoy creating projects that turn theory into working applications.",
  skills: "Programming: Java, C, Python, JavaScript\nWeb: HTML, CSS, JavaScript, Responsive Design\nTools: Git, GitHub, VS Code, GCC, Flex\nComputer Science: Data Structures, Algorithms, Compiler Design",
  email: "prasanna.pandarkar25@vupune.ac.in",
  github: "https://github.com/pandarkar25-developer",
  linkedin: "",
  projects: [{
    title: "Arithmetic Specification Language",
    description: "A Flex-based lexical analyzer that identifies numbers, identifiers, arithmetic operators, parentheses, and unknown tokens.",
    tags: "Flex, C, Compiler Design",
    link: "https://github.com/pandarkar25-developer/Arithmetic_Specification_Language_Lexica_Analyzer"
  }]
};

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function link(text, url, cls) {
  const a = el("a", text, cls);
  if (/^(https?:|mailto:)/i.test(url)) a.href = url;
  return a;
}

function render() {
  $("name").textContent = data.name;
  $("intro").textContent = data.intro;
  $("aboutText").textContent = data.about;
  $("skillGrid").replaceChildren(...data.skills.split("\n").filter(l => l.trim()).map(line => {
    const [title, ...rest] = line.split(":");
    const card = el("div", "", "card");
    card.append(el("h3", title), el("p", rest.join(":").trim()));
    return card;
  }));
  $("projectGrid").replaceChildren(...data.projects.map((p, i) => {
    const card = el("article", "", "project");
    const tags = el("div", "", "tags");
    tags.append(...p.tags.split(",").filter(t => t.trim()).map(t => el("span", t.trim())));
    card.append(el("div", String(i + 1).padStart(2, "0"), "number"), el("h3", p.title), el("p", p.description), tags);
    if (p.link) card.append(link("View on GitHub", p.link, "project-link"));
    return card;
  }));
  const links = [];
  if (data.email) links.push(link("Email", "mailto:" + data.email));
  if (data.github) links.push(link("GitHub", data.github));
  if (data.linkedin) links.push(link("LinkedIn", data.linkedin));
  $("contactLinks").replaceChildren(...links);
}

/* Editor */
const fields = { fName: "name", fIntro: "intro", fAbout: "about", fSkills: "skills", fEmail: "email", fGithub: "github", fLinkedin: "linkedin" };

function addProjectForm(p = { title: "", description: "", tags: "", link: "" }) {
  const box = el("fieldset");
  for (const key of ["title", "description", "tags", "link"]) {
    const label = el("label", key[0].toUpperCase() + key.slice(1));
    const input = el(key === "description" ? "textarea" : "input");
    input.dataset.key = key;
    input.value = p[key];
    label.append(input);
    box.append(label);
  }
  const row = el("div", "", "row");
  const up = el("button", "Move up", "button");
  up.onclick = () => box.previousElementSibling?.before(box);
  const del = el("button", "Remove", "button");
  del.onclick = () => box.remove();
  row.append(up, del);
  box.append(row);
  $("fProjects").append(box);
}

$("openEditor").onclick = () => {
  for (const [id, key] of Object.entries(fields)) $(id).value = data[key];
  $("fProjects").replaceChildren();
  data.projects.forEach(addProjectForm);
  $("repoList").replaceChildren();
  $("ghUser").value = GITHUB_USER;
  $("status").textContent = "";
  $("editor").showModal();
};
$("addProject").onclick = () => addProjectForm();
$("cancel").onclick = () => $("editor").close();

$("loadRepos").onclick = async () => {
  $("status").textContent = "Loading repositories…";
  try {
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent($("ghUser").value.trim())}/repos?sort=updated&per_page=100`);
    if (!res.ok) throw new Error(res.status === 404 ? "username not found" : "GitHub returned " + res.status);
    const repos = await res.json();
    $("repoList").replaceChildren(...repos.map(r => {
      const label = el("label");
      const tick = el("input");
      tick.type = "checkbox";
      tick.onchange = () => {
        if (!tick.checked) return;
        addProjectForm({
          title: r.name.replace(/[-_]/g, " "),
          description: r.description || "",
          tags: [r.language, ...(r.topics || [])].filter(Boolean).join(", "),
          link: r.html_url
        });
        tick.disabled = true;
      };
      label.append(tick, r.name);
      return label;
    }));
    $("status").textContent = repos.length ? "Tick a repository to add it to your projects." : "No public repositories found.";
  } catch (e) {
    $("status").textContent = "Could not load repositories: " + e.message;
  }
};

render();

/* Firebase: runs once the config is filled in */
if (firebaseConfig.apiKey === "PASTE_HERE") {
  $("signIn").onclick = () => alert("Add your Firebase settings in firebase-config.js first.");
} else {
  const base = "https://www.gstatic.com/firebasejs/10.12.2/";
  const [{ initializeApp }, A, F] = await Promise.all(
    ["firebase-app.js", "firebase-auth.js", "firebase-firestore.js"].map(f => import(base + f)));
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  const ref = F.doc(F.getFirestore(app), "portfolio", "main");
  let loaded = false;

  $("signIn").onclick = () => A.signInWithPopup(auth, new A.GoogleAuthProvider()).catch(e => alert("Sign in failed: " + e.message));
  $("signOut").onclick = () => A.signOut(auth);

  try {
    const snap = await F.getDoc(ref);
    if (snap.exists()) { data = { ...data, ...snap.data() }; render(); }
    loaded = true;
  } catch (e) {
    console.error("Could not load saved portfolio", e);
  }

  A.onAuthStateChanged(auth, user => {
    const owner = user?.email === OWNER_EMAIL;
    if (user && !owner) { alert("This account can't edit this portfolio."); A.signOut(auth); }
    $("editBar").classList.toggle("hidden", !(owner && loaded));
    $("signIn").classList.toggle("hidden", owner);
  });

  $("save").onclick = async () => {
    const next = {};
    for (const [id, key] of Object.entries(fields)) next[key] = $(id).value.trim();
    next.projects = [...$("fProjects").children].map(box =>
      Object.fromEntries([...box.querySelectorAll("[data-key]")].map(i => [i.dataset.key, i.value.trim()]))
    ).filter(p => p.title);
    $("status").textContent = "Saving…";
    try {
      await F.setDoc(ref, next);
      data = next;
      render();
      $("editor").close();
    } catch (e) {
      $("status").textContent = "Could not save: " + e.message;
    }
  };
}