// Get DOM elements
const form = document.getElementById('add-card-form');
const categoryForm = document.getElementById('add-category-form');
const titleInput = document.getElementById('card-title');
const descriptionInput = document.getElementById('card-description');
const categoryInput = document.getElementById('card-category');
const categoryNameInput = document.getElementById('category-name');
const cardsContainer = document.getElementById('cards-container');
const cardCount = document.getElementById('card-count');
const swipeCards = document.getElementById('swipe-cards');
const categoryFilter = document.getElementById('category-filter');
const libraryCategoryFilter = document.getElementById('library-category-filter');
const categoriesList = document.getElementById('categories-list');
const remainingCount = document.getElementById('remaining-count');
const studiedCount = document.getElementById('studied-count');
const swipeLeftBtn = document.getElementById('swipe-left');
const swipeRightBtn = document.getElementById('swipe-right');
const sidebarContent = document.getElementById('sidebar-content');
const toggleSidebarBtn = document.getElementById('toggle-sidebar');
const sidebar = document.querySelector('.sidebar');
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-card-form');
const editCardId = document.getElementById('edit-card-id');
const editTitleInput = document.getElementById('edit-card-title');
const editCategoryInput = document.getElementById('edit-card-category');
const editDescriptionInput = document.getElementById('edit-card-description');

// Navigation
const navButtons = document.querySelectorAll('.nav-btn');
const viewSections = document.querySelectorAll('.view-section');

// Load data from localStorage
let cards = JSON.parse(localStorage.getItem('philosophyCards')) || [];
let categories = JSON.parse(localStorage.getItem('philosophyCategories')) || [];
let swipeState = {
    currentCards: [],
    currentIndex: 0,
    studiedInSession: 0
};

// Initialize the app
function init() {
    setupNavigation();
    renderCategories();
    updateCategorySelects();
    renderCards();
    updateCardCount();
    setupSwipeView();
    setupSwipeButtons();
    setupKeyboardNavigation();
    renderSidebar();
    setupSidebarToggle();
    setupEditForm();
}

// Navigation between views
function setupNavigation() {
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetView = btn.dataset.view;

            // Update active button
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Update active view
            viewSections.forEach(section => section.classList.remove('active'));
            const targetSection = document.getElementById(`${targetView}-view`);
            targetSection.classList.add('active');

            // Scroll to top on mobile devices
            if (window.innerWidth <= 768) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }

            // Refresh swipe view when switching to study mode
            if (targetView === 'study') {
                setupSwipeView();
            }
        });
    });
}

// Sidebar toggle
function setupSidebarToggle() {
    toggleSidebarBtn.addEventListener('click', () => {
        sidebar.classList.toggle('collapsed');
    });
}

// Render sidebar
function renderSidebar() {
    if (cards.length === 0) {
        sidebarContent.innerHTML = '<p class="empty-state">No cards yet</p>';
        return;
    }

    // Group cards by category
    const categorizedCards = {};

    categories.forEach(cat => {
        categorizedCards[cat.id] = {
            category: cat,
            cards: cards.filter(card => card.categoryId === cat.id)
        };
    });

    // Add uncategorized cards
    const uncategorized = cards.filter(card => !card.categoryId || !categories.find(c => c.id === card.categoryId));
    if (uncategorized.length > 0) {
        categorizedCards['uncategorized'] = {
            category: { id: 'uncategorized', name: 'Uncategorized' },
            cards: uncategorized
        };
    }

    let html = '';
    Object.values(categorizedCards).forEach(({ category, cards: catCards }) => {
        if (catCards.length === 0) return;

        html += `
            <div class="category-folder" data-category-id="${category.id}">
                <div class="folder-header" onclick="toggleFolder(${category.id})">
                    <span class="folder-icon">▼</span>
                    <span class="folder-name">${escapeHtml(category.name)}</span>
                    <span class="folder-count">${catCards.length}</span>
                </div>
                <div class="folder-cards">
                    ${catCards.map(card => `
                        <div class="sidebar-card-item" onclick="viewCard(${card.id})">
                            <div class="sidebar-card-title">${escapeHtml(card.title)}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    });

    sidebarContent.innerHTML = html || '<p class="empty-state">No cards yet</p>';
}

// Toggle folder
function toggleFolder(categoryId) {
    const folder = document.querySelector(`.category-folder[data-category-id="${categoryId}"]`);
    if (folder) {
        folder.classList.toggle('collapsed');
    }
}

// View card from sidebar
function viewCard(cardId) {
    const card = cards.find(c => c.id === cardId);
    if (!card) return;

    // Switch to library view
    navButtons.forEach(b => b.classList.remove('active'));
    const libraryBtn = Array.from(navButtons).find(btn => btn.dataset.view === 'library');
    if (libraryBtn) libraryBtn.classList.add('active');

    viewSections.forEach(section => section.classList.remove('active'));
    document.getElementById('library-view').classList.add('active');

    // Highlight the card in library
    setTimeout(() => {
        const cardElements = document.querySelectorAll('.card');
        cardElements.forEach(el => {
            if (el.querySelector(`button[onclick="deleteCard(${cardId})"]`)) {
                el.style.border = '3px solid #667eea';
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                setTimeout(() => {
                    el.style.border = '';
                }, 2000);
            }
        });
    }, 100);

    // Update sidebar active state
    document.querySelectorAll('.sidebar-card-item').forEach(item => {
        item.classList.remove('active');
    });

    // Highlight the clicked card in sidebar
    const sidebarItems = document.querySelectorAll('.sidebar-card-item');
    sidebarItems.forEach(item => {
        if (item.getAttribute('onclick')?.includes(`viewCard(${cardId})`)) {
            item.classList.add('active');
        }
    });
}

// Add new category
categoryForm.addEventListener('submit', function(e) {
    e.preventDefault();

    const categoryName = categoryNameInput.value.trim();

    if (categories.some(cat => cat.name.toLowerCase() === categoryName.toLowerCase())) {
        showFeedback('Category already exists!', 'error');
        return;
    }

    const newCategory = {
        id: Date.now(),
        name: categoryName,
        createdAt: new Date().toISOString()
    };

    categories.push(newCategory);
    saveCategories();
    renderCategories();
    updateCategorySelects();
    renderSidebar();

    categoryNameInput.value = '';
    showFeedback('Category added!');
});

// Add new card
form.addEventListener('submit', function(e) {
    e.preventDefault();

    const newCard = {
        id: Date.now(),
        title: titleInput.value.trim(),
        description: descriptionInput.value.trim(),
        categoryId: parseInt(categoryInput.value),
        createdAt: new Date().toLocaleDateString()
    };

    cards.unshift(newCard);
    saveCards();
    renderCards();
    updateCardCount();
    renderSidebar();

    // Clear form
    titleInput.value = '';
    descriptionInput.value = '';
    categoryInput.value = '';
    titleInput.focus();

    showFeedback('Card added successfully!');
});

// Setup edit form
function setupEditForm() {
    editForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const cardId = parseInt(editCardId.value);
        const cardIndex = cards.findIndex(c => c.id === cardId);

        if (cardIndex === -1) {
            showFeedback('Card not found!', 'error');
            return;
        }

        // Update card
        cards[cardIndex] = {
            ...cards[cardIndex],
            title: editTitleInput.value.trim(),
            description: editDescriptionInput.value.trim(),
            categoryId: parseInt(editCategoryInput.value)
        };

        saveCards();
        renderCards();
        renderSidebar();
        closeEditModal();
        showFeedback('Card updated successfully!');
    });
}

// Open edit modal
function openEditModal(cardId) {
    const card = cards.find(c => c.id === cardId);
    if (!card) return;

    editCardId.value = card.id;
    editTitleInput.value = card.title;
    editDescriptionInput.value = card.description;
    editCategoryInput.value = card.categoryId || '';

    // Update category dropdown
    updateEditCategorySelect();

    editModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Close edit modal
function closeEditModal() {
    editModal.classList.remove('active');
    document.body.style.overflow = '';
    editForm.reset();
}

// Update edit category dropdown
function updateEditCategorySelect() {
    const options = categories.map(cat =>
        `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`
    ).join('');
    editCategoryInput.innerHTML = '<option value="">Select a category</option>' + options;

    // Re-select the current category
    const currentCategoryId = editCardId.value ? cards.find(c => c.id === parseInt(editCardId.value))?.categoryId : null;
    if (currentCategoryId) {
        editCategoryInput.value = currentCategoryId;
    }
}

// Close modal when clicking outside
editModal.addEventListener('click', function(e) {
    if (e.target === editModal) {
        closeEditModal();
    }
});

// ESC key to close modal
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && editModal.classList.contains('active')) {
        closeEditModal();
    }
});

// Swipe functionality
function setupSwipeView() {
    const selectedCategory = categoryFilter.value;

    // Filter cards based on category
    if (selectedCategory === 'all') {
        swipeState.currentCards = [...cards];
    } else {
        swipeState.currentCards = cards.filter(card => card.categoryId === parseInt(selectedCategory));
    }

    swipeState.currentIndex = 0;
    swipeState.studiedInSession = 0;

    updateSwipeStats();
    renderSwipeCard();
}

function renderSwipeCard() {
    swipeCards.innerHTML = '';

    if (swipeState.currentIndex >= swipeState.currentCards.length) {
        swipeCards.innerHTML = `
            <div class="no-cards-message">
                <h3>🎉 All Done!</h3>
                <p>You've studied all cards in this category.</p>
            </div>
        `;
        return;
    }

    const card = swipeState.currentCards[swipeState.currentIndex];
    const category = categories.find(cat => cat.id === card.categoryId);

    const cardElement = document.createElement('div');
    cardElement.className = 'swipe-card';
    cardElement.innerHTML = `
        <div class="swipe-card-category">${escapeHtml(category ? category.name : 'Uncategorized')}</div>
        <div class="swipe-card-title">${escapeHtml(card.title)}</div>
        <div class="swipe-card-description">${escapeHtml(card.description)}</div>
    `;

    // Add swipe functionality
    let startX = 0;
    let currentX = 0;
    let isDragging = false;

    const onStart = (e) => {
        isDragging = true;
        startX = e.type.includes('mouse') ? e.clientX : e.touches[0].clientX;
        cardElement.classList.add('swiping');
    };

    const onMove = (e) => {
        if (!isDragging) return;

        currentX = e.type.includes('mouse') ? e.clientX : e.touches[0].clientX;
        const diff = currentX - startX;
        const rotation = diff / 20;

        cardElement.style.transform = `translateX(${diff}px) rotate(${rotation}deg)`;

        // Visual feedback at 50% of threshold
        const cardWidth = cardElement.offsetWidth;
        const swipeThreshold = Math.max(cardWidth * 0.25, 80);
        if (Math.abs(diff) > swipeThreshold * 0.5) {
            cardElement.style.opacity = 0.7;
        } else {
            cardElement.style.opacity = 1;
        }
    };

    const onEnd = () => {
        if (!isDragging) return;
        isDragging = false;

        const diff = currentX - startX;
        cardElement.classList.remove('swiping');

        // Dynamic threshold: 25% of card width or minimum 80px
        const cardWidth = cardElement.offsetWidth;
        const swipeThreshold = Math.max(cardWidth * 0.25, 80);

        if (Math.abs(diff) > swipeThreshold) {
            // Swipe completed
            const direction = diff > 0 ? 'right' : 'left';
            animateSwipeOut(cardElement, direction);

            setTimeout(() => {
                swipeState.currentIndex++;
                swipeState.studiedInSession++;
                updateSwipeStats();
                renderSwipeCard();
            }, 300);
        } else {
            // Snap back
            cardElement.style.transform = '';
            cardElement.style.opacity = '';
        }

        startX = 0;
        currentX = 0;
    };

    // Mouse events
    cardElement.addEventListener('mousedown', onStart);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onEnd);

    // Touch events
    cardElement.addEventListener('touchstart', onStart);
    document.addEventListener('touchmove', onMove);
    document.addEventListener('touchend', onEnd);

    swipeCards.appendChild(cardElement);
}

function animateSwipeOut(element, direction) {
    const distance = direction === 'right' ? 1000 : -1000;
    element.style.transition = 'transform 0.3s ease, opacity 0.3s ease';
    element.style.transform = `translateX(${distance}px) rotate(${direction === 'right' ? 30 : -30}deg)`;
    element.style.opacity = '0';
}

function updateSwipeStats() {
    const remaining = swipeState.currentCards.length - swipeState.currentIndex;
    remainingCount.textContent = remaining;
    studiedCount.textContent = swipeState.studiedInSession;

    // Enable/disable buttons based on card availability
    const hasCards = swipeState.currentIndex < swipeState.currentCards.length;
    swipeLeftBtn.disabled = !hasCards;
    swipeRightBtn.disabled = !hasCards;
}

// Setup button controls
function setupSwipeButtons() {
    swipeLeftBtn.addEventListener('click', () => swipeCard('left'));
    swipeRightBtn.addEventListener('click', () => swipeCard('right'));
}

// Setup keyboard navigation
function setupKeyboardNavigation() {
    document.addEventListener('keydown', (e) => {
        // Only handle arrow keys when in study view
        const studyView = document.getElementById('study-view');
        if (!studyView.classList.contains('active')) return;

        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            swipeCard('left');
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            swipeCard('right');
        }
    });
}

// Swipe card in a direction
function swipeCard(direction) {
    if (swipeState.currentIndex >= swipeState.currentCards.length) return;

    const cardElement = swipeCards.querySelector('.swipe-card');
    if (!cardElement) return;

    animateSwipeOut(cardElement, direction);

    setTimeout(() => {
        swipeState.currentIndex++;
        swipeState.studiedInSession++;
        updateSwipeStats();
        renderSwipeCard();

        // Show feedback
        const message = direction === 'left' ? 'Marked as learned' : 'Will review again';
        showFeedback(message);
    }, 300);
}

// Render all cards in library
function renderCards() {
    const selectedCategory = libraryCategoryFilter.value;
    let filteredCards = cards;

    if (selectedCategory !== 'all') {
        filteredCards = cards.filter(card => card.categoryId === parseInt(selectedCategory));
    }

    if (filteredCards.length === 0) {
        cardsContainer.innerHTML = '<p class="empty-state">No cards in this category.</p>';
        return;
    }

    cardsContainer.innerHTML = filteredCards.map(card => {
        const category = categories.find(cat => cat.id === card.categoryId);
        return `
            <div class="card">
                <div class="card-title">${escapeHtml(card.title)}</div>
                <div class="card-category" style="display: inline-block; background: #667eea; color: white; padding: 4px 12px; border-radius: 12px; font-size: 0.85rem; margin-bottom: 10px;">
                    ${escapeHtml(category ? category.name : 'Uncategorized')}
                </div>
                <div class="card-description">${escapeHtml(card.description)}</div>
                <div class="card-footer">
                    <span class="card-date">Added: ${card.createdAt}</span>
                    <div>
                        <button class="btn-edit" onclick="openEditModal(${card.id})">Edit</button>
                        <button class="btn-delete" onclick="deleteCard(${card.id})">Delete</button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Render categories list
function renderCategories() {
    if (categories.length === 0) {
        categoriesList.innerHTML = '<p class="empty-state">No categories yet. Create your first one!</p>';
        return;
    }

    categoriesList.innerHTML = categories.map(category => {
        const cardCount = cards.filter(card => card.categoryId === category.id).length;
        return `
            <div class="category-item">
                <div>
                    <span class="category-name">${escapeHtml(category.name)}</span>
                    <span class="category-count">(${cardCount} cards)</span>
                </div>
                <button class="btn-delete" onclick="deleteCategory(${category.id})">Delete</button>
            </div>
        `;
    }).join('');
}

// Update category dropdowns
function updateCategorySelects() {
    const options = categories.map(cat =>
        `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`
    ).join('');

    categoryInput.innerHTML = '<option value="">Select a category</option>' + options;
    categoryFilter.innerHTML = '<option value="all">All Categories</option>' + options;
    libraryCategoryFilter.innerHTML = '<option value="all">All Categories</option>' + options;
}

// Category filter listeners
categoryFilter.addEventListener('change', setupSwipeView);
libraryCategoryFilter.addEventListener('change', renderCards);

// Delete card
function deleteCard(id) {
    if (confirm('Are you sure you want to delete this card?')) {
        cards = cards.filter(card => card.id !== id);
        saveCards();
        renderCards();
        updateCardCount();
        renderSidebar();
        showFeedback('Card deleted');
    }
}

// Delete category
function deleteCategory(id) {
    const cardsInCategory = cards.filter(card => card.categoryId === id).length;

    if (cardsInCategory > 0) {
        if (!confirm(`This category has ${cardsInCategory} card(s). Delete anyway? Cards will remain but be uncategorized.`)) {
            return;
        }
    }

    categories = categories.filter(cat => cat.id !== id);
    saveCategories();
    renderCategories();
    updateCategorySelects();
    renderSidebar();
    showFeedback('Category deleted');
}

// Save functions
function saveCards() {
    localStorage.setItem('philosophyCards', JSON.stringify(cards));
}

function saveCategories() {
    localStorage.setItem('philosophyCategories', JSON.stringify(categories));
}

// Update card count
function updateCardCount() {
    const count = cards.length;
    cardCount.textContent = `${count} ${count === 1 ? 'card' : 'cards'}`;
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Show feedback message
function showFeedback(message, type = 'success') {
    const feedback = document.createElement('div');
    feedback.textContent = message;
    const bgColor = type === 'error' ? '#ff4757' : '#4CAF50';
    feedback.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${bgColor};
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(feedback);

    setTimeout(() => {
        feedback.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => feedback.remove(), 300);
    }, 2000);
}

// Add animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Initialize app when page loads
init();
