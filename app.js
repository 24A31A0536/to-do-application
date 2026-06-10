// ==========================================
// 1. STATE & GLOBAL VARIABLES
// ==========================================

// If localStorage is empty, we pre-populate it with sample tasks
const defaultTasks = [
    { id: "1", text: "🚀 Launch the new project layout", completed: false },
    { id: "2", text: "☕ Buy specialty coffee beans", completed: true },
    { id: "3", text: "📚 Read 10 pages of my book", completed: false },
    { id: "4", text: "🏃‍♂️ Morning cardio session", completed: false }
];

let todos = JSON.parse(localStorage.getItem('todos')) || defaultTasks;
let currentFilter = 'all'; 

// Cache DOM Elements
const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const todoList = document.getElementById('todo-list');
const filtersContainer = document.getElementById('todo-filters');
const todoStats = document.getElementById('todo-stats');

// ==========================================
// 2. CORE FUNCTIONS (CRUD & STATE)
// ==========================================
function saveAndRender() {
    localStorage.setItem('todos', JSON.stringify(todos));
    render();
}

// CREATE
function addTodo(text) {
    const newTodo = {
        id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
        text: text.trim(),
        completed: false
    };
    todos.push(newTodo);
    saveAndRender();
}

// READ/UPDATE: Toggle complete status
function toggleTodo(id) {
    todos = todos.map(todo => {
        if (todo.id === id) {
            return { ...todo, completed: !todo.completed };
        }
        return todo;
    });
    saveAndRender();
}

// UPDATE: Edit task text
function editTodo(id, newText) {
    if (!newText.trim()) {
        deleteTodo(id);
        return;
    }
    todos = todos.map(todo => {
        if (todo.id === id) {
            return { ...todo, text: newText.trim() };
        }
        return todo;
    });
    saveAndRender();
}

// DELETE
function deleteTodo(id) {
    todos = todos.filter(todo => todo.id !== id);
    saveAndRender();
}

// ==========================================
// 3. UI RENDERING ENGINE
// ==========================================
function render() {
    const filteredTodos = todos.filter(todo => {
        if (currentFilter === 'active') return !todo.completed;
        if (currentFilter === 'completed') return todo.completed;
        return true; 
    });

    todoList.innerHTML = '';

    if (filteredTodos.length === 0) {
        todoList.innerHTML = `
            <li class="p-8 text-center text-sm text-slate-400 italic">
                No tasks found in this view.
            </li>
        `;
    } else {
        filteredTodos.forEach(todo => {
            const li = document.createElement('li');
            li.className = `flex items-center justify-between p-4 transition-all ${todo.completed ? 'bg-slate-50/40 backdrop-blur-sm' : 'bg-white/40'}`;
            li.dataset.id = todo.id;

            li.innerHTML = `
                <div class="flex items-center gap-3 flex-1 min-w-0">
                    <button data-action="toggle" class="w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ${
                        todo.completed 
                        ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-500/20' 
                        : 'border-slate-300 hover:border-slate-400 bg-white'
                    }">
                        ${todo.completed ? '<i class="fa-solid fa-check text-[10px] pointer-events-none"></i>' : ''}
                    </button>
                    <span 
                        data-action="edit-trigger" 
                        class="text-sm truncate cursor-pointer flex-1 py-1 px-2 rounded-lg hover:bg-slate-200/50 transition-colors ${
                            todo.completed ? 'line-through text-slate-400' : 'text-slate-700 font-medium'
                        }"
                        title="Click to edit"
                    >
                        ${escapeHTML(todo.text)}
                    </span>
                </div>
                <button 
                    data-action="delete" 
                    class="text-slate-400 hover:text-rose-500 p-2 rounded-lg hover:bg-rose-50 transition-colors ml-2 shrink-0"
                    aria-label="Delete task"
                >
                    <i class="fa-regular fa-trash-can pointer-events-none"></i>
                </button>
            `;
            todoList.appendChild(li);
        });
    }

    // Update Statistics Counter
    const activeCount = todos.filter(todo => !todo.completed).length;
    todoStats.textContent = `${activeCount} item${activeCount === 1 ? '' : 's'} left`;

    // Update active state visual on Filter Buttons
    Array.from(filtersContainer.children).forEach(button => {
        if (button.dataset.filter === currentFilter) {
            button.className = "px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold shadow-sm";
        } else {
            button.className = "px-3 py-1 rounded-lg text-slate-500 hover:bg-slate-200/70 text-xs font-semibold transition-colors";
        }
    });
}

// XSS Security Helper
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}

// ==========================================
// 4. EVENT LISTENERS & DELEGATION
// ==========================================
todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const taskText = todoInput.value.trim();
    if (taskText) {
        addTodo(taskText);
        todoInput.value = '';
    }
});

// Combined dynamic item clicks (Toggle, Delete, Edit Trigger)
todoList.addEventListener('click', (e) => {
    const target = e.target;
    const listItem = target.closest('li');
    if (!listItem) return;
    
    const id = listItem.dataset.id;
    const action = target.dataset.action;

    if (action === 'toggle') {
        toggleTodo(id);
    } else if (action === 'delete') {
        deleteTodo(id);
    } else if (action === 'edit-trigger') {
        const todo = todos.find(t => t.id === id);
        if (todo && todo.completed) return; 
        handleInlineEdit(listItem, id);
    }
});

// Dynamic Inline Editing Configuration
function handleInlineEdit(listItem, id) {
    const textSpan = listItem.querySelector('[data-action="edit-trigger"]');
    const originalText = textSpan.textContent.trim();
    
    const input = document.createElement('input');
    input.type = 'text';
    input.value = originalText;
    input.className = "text-sm w-full bg-white border border-indigo-400 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner";
    
    textSpan.replaceWith(input);
    input.focus();

    let isSaved = false;
    const saveChanges = () => {
        if (isSaved) return;
        isSaved = true;
        editTodo(id, input.value);
    };

    input.addEventListener('blur', saveChanges);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') saveChanges();
        if (e.key === 'Escape') {
            isSaved = true; 
            render(); 
        }
    });
}

// Filter button target handler
filtersContainer.addEventListener('click', (e) => {
    const filterType = e.target.dataset.filter;
    if (filterType) {
        currentFilter = filterType;
        render();
    }
});

// Initialize display layer on script download
document.addEventListener('DOMContentLoaded', render);