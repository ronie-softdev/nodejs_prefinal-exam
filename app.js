class TransactionManager {
    constructor() {
        this.currentPage = 1;
        this.totalPages = 1;
        this.limit = 10;
        this.currentFilters = {};
        this.editingId = null;
        this.searchTimeout = null;
        
        this.categories = {
            income: ['Salary', 'Freelance', 'Investment', 'Bonus', 'Other Income'],
            expense: ['Food', 'Transport', 'Entertainment', 'Utilities', 'Rent', 'Healthcare', 'Education', 'Shopping', 'Other Expense'],
            transfer: ['Bank Transfer', 'Wire Transfer', 'Digital Wallet', 'Other Transfer']
        };

        this.initializeEventListeners();
        this.loadTransactions();
        this.loadSummary();
    }

    initializeEventListeners() {
        window.addEventListener('online', () => this.showNotification('Connection restored', 'success'));
        window.addEventListener('offline', () => this.showNotification('Connection lost', 'warning'));
    }

    async loadTransactions() {
        this.showLoading();
        
        try {
            const filters = this.getCurrentFilters();
            const queryParams = new URLSearchParams({
                page: this.currentPage,
                limit: this.limit,
                ...filters
            });

            const response = await fetch(`/api/transactions?${queryParams}`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();
            
            if (result.success) {
                this.displayTransactions(result.data.transactions);
                this.updatePagination(result.data.pagination);
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            console.error('Error loading transactions:', error);
            this.showNotification('Failed to load transactions: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    async loadSummary() {
        try {
            const response = await fetch('/api/transactions/summary');
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();
            
            if (result.success) {
                this.updateSummary(result.data);
            }
        } catch (error) {
            console.error('Error loading summary:', error);
        }
    }

    getCurrentFilters() {
        const filters = {};
        const typeFilter = document.getElementById('type-filter').value;
        const statusFilter = document.getElementById('status-filter').value;
        const searchQuery = document.getElementById('search-input').value;

        if (typeFilter) filters.type = typeFilter;
        if (statusFilter) filters.status = statusFilter;

        return filters;
    }

    displayTransactions(transactions) {
        const tbody = document.getElementById('transactions-table-body');
        
        if (transactions.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 40px;">
                        <i class="fas fa-inbox" style="font-size: 3rem; color: #bdc3c7; margin-bottom: 15px;"></i>
                        <p>No transactions found</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = transactions.map(transaction => `
            <tr>
                <td>
                    <strong>${transaction.transaction_id}</strong>
                    ${transaction.description ? `<br><small>${this.truncateText(transaction.description, 30)}</small>` : ''}
                </td>
                <td>
                    <strong style="color: ${this.getAmountColor(transaction.type, transaction.amount)}">
                        ${this.formatCurrency(transaction.amount, transaction.currency)}
                    </strong>
                </td>
                <td>
                    <span class="type-badge type-${transaction.type}">
                        ${this.capitalizeFirst(transaction.type)}
                    </span>
                </td>
                <td>${transaction.category}</td>
                <td>${this.truncateText(transaction.description || 'No description', 50)}</td>
                <td>
                    <span class="status-badge status-${transaction.status}">
                        ${this.capitalizeFirst(transaction.status)}
                    </span>
                </td>
                <td>${this.formatDate(transaction.created_at)}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-warning" onclick="transactionManager.editTransaction(${transaction.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="transactionManager.deleteTransaction(${transaction.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    updatePagination(pagination) {
        this.currentPage = pagination.page;
        this.totalPages = pagination.pages;

        document.getElementById('page-info').textContent = `Page ${pagination.page} of ${pagination.pages}`;
        document.getElementById('prev-page').disabled = pagination.page <= 1;
        document.getElementById('next-page').disabled = pagination.page >= pagination.pages;
    }

    updateSummary(summaryData) {
        let totalIncome = 0;
        let totalExpense = 0;
        let totalTransfer = 0;

        summaryData.forEach(item => {
            if (item.type === 'income') totalIncome = parseFloat(item.total_amount);
            if (item.type === 'expense') totalExpense = parseFloat(item.total_amount);
            if (item.type === 'transfer') totalTransfer = parseFloat(item.total_amount);
        });

        document.getElementById('total-income').textContent = this.formatCurrency(totalIncome);
        document.getElementById('total-expense').textContent = this.formatCurrency(totalExpense);
        document.getElementById('total-transfer').textContent = this.formatCurrency(totalTransfer);
        document.getElementById('net-balance').textContent = this.formatCurrency(totalIncome - totalExpense);
    }

    async handleFormSubmit(event) {
        event.preventDefault();
        
        const formData = new FormData(event.target);
        const transactionData = {
            amount: parseFloat(formData.get('amount')),
            currency: formData.get('currency'),
            type: formData.get('type'),
            category: formData.get('category'),
            description: formData.get('description'),
            status: formData.get('status'),
            created_by: formData.get('created_by')
        };

        try {
            this.showLoading();
            
            let response;
            if (this.editingId) {
                response = await fetch(`/api/transactions/${this.editingId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(transactionData)
                });
            } else {
                response = await fetch('/api/transactions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(transactionData)
                });
            }

            const result = await response.json();
            
            if (result.success) {
                this.showNotification(
                    this.editingId ? 'Transaction updated successfully' : 'Transaction created successfully',
                    'success'
                );
                this.closeModal();
                this.loadTransactions();
                this.loadSummary();
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            console.error('Error saving transaction:', error);
            this.showNotification('Failed to save transaction: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    async editTransaction(id) {
        try {
            this.showLoading();
            
            const response = await fetch(`/api/transactions/${id}`);
            const result = await response.json();
            
            if (result.success) {
                this.editingId = id;
                this.populateForm(result.data);
                this.showModal('Edit Transaction');
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            console.error('Error loading transaction:', error);
            this.showNotification('Failed to load transaction: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    async deleteTransaction(id) {
        if (!confirm('Are you sure you want to delete this transaction? This action cannot be undone.')) {
            return;
        }

        try {
            this.showLoading();
            
            const response = await fetch(`/api/transactions/${id}`, {
                method: 'DELETE'
            });

            const result = await response.json();
            
            if (result.success) {
                this.showNotification('Transaction deleted successfully', 'success');
                this.loadTransactions();
                this.loadSummary();
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            console.error('Error deleting transaction:', error);
            this.showNotification('Failed to delete transaction: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    populateForm(transaction) {
        document.getElementById('amount').value = transaction.amount;
        document.getElementById('currency').value = transaction.currency;
        document.getElementById('type').value = transaction.type;
        document.getElementById('status').value = transaction.status;
        document.getElementById('description').value = transaction.description || '';
        document.getElementById('created_by').value = transaction.created_by;
        
        this.updateCategoryOptions(transaction.type);
        document.getElementById('category').value = transaction.category;
    }

    updateCategoryOptions(type) {
        const categorySelect = document.getElementById('category');
        const categories = this.categories[type] || [];
        
        categorySelect.innerHTML = '<option value="">Select Category</option>' +
            categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
    }

    showModal(title) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('submit-btn').textContent = 
            this.editingId ? 'Update Transaction' : 'Create Transaction';
        document.getElementById('transaction-modal').style.display = 'block';
    }

    closeModal() {
        document.getElementById('transaction-modal').style.display = 'none';
        document.getElementById('transaction-form').reset();
        this.editingId = null;
    }

    showLoading() {
        document.getElementById('loading').classList.remove('hidden');
    }

    hideLoading() {
        document.getElementById('loading').classList.add('hidden');
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <span>${message}</span>
            <button onclick="this.parentElement.remove()">&times;</button>
        `;

        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '15px 20px',
            borderRadius: '5px',
            color: 'white',
            zIndex: '10000',
            minWidth: '300px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: type === 'error' ? '#e74c3c' : 
                           type === 'success' ? '#27ae60' : 
                           type === 'warning' ? '#f39c12' : '#3498db',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
        });

        document.body.appendChild(notification);

        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }

    changePage(direction) {
        const newPage = this.currentPage + direction;
        if (newPage >= 1 && newPage <= this.totalPages) {
            this.currentPage = newPage;
            this.loadTransactions();
        }
    }

    debounceSearch() {
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            this.currentPage = 1;
            this.loadTransactions();
        }, 500);
    }

    formatCurrency(amount, currency = 'USD') {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency
        }).format(amount);
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substr(0, maxLength) + '...';
    }

    getAmountColor(type, amount) {
        switch (type) {
            case 'income': return '#27ae60';
            case 'expense': return '#e74c3c';
            case 'transfer': return '#3498db';
            default: return '#2c3e50';
        }
    }
}

function handleTypeChange() {
    const type = document.getElementById('type').value;
    transactionManager.updateCategoryOptions(type);
}

function showAddTransactionModal() {
    transactionManager.editingId = null;
    document.getElementById('transaction-form').reset();
    transactionManager.showModal('Add New Transaction');
}

function closeModal() {
    transactionManager.closeModal();
}

function debounceSearch() {
    transactionManager.debounceSearch();
}

function changePage(direction) {
    transactionManager.changePage(direction);
}

function handleFormSubmit(event) {
    transactionManager.handleFormSubmit(event);
}

const transactionManager = new TransactionManager();

document.addEventListener('DOMContentLoaded', function() {
    const style = document.createElement('style');
    style.textContent = `
        .notification button {
            background: none;
            border: none;
            color: white;
            font-size: 18px;
            cursor: pointer;
            margin-left: 15px;
        }
    `;
    document.head.appendChild(style);
});