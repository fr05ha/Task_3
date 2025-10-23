// Main class for managing the dashboard
class PropertyDashboard {
    constructor() {
        this.currentData = null;
        this.charts = {};
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadInitialData();
    }

    setupEventListeners() {
        const searchForm = document.getElementById('searchForm');
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.searchProperties();
        });
    }

    async loadInitialData() {
        this.showLoading();
        try {
            const data = await this.fetchData('');
            this.displayData(data);
        } catch (error) {
            this.showError('Data loading error: ' + error.message);
        } finally {
            this.hideLoading();
        }
    }

    async searchProperties() {
        const suburbInput = document.getElementById('suburbInput');
        const suburb = suburbInput.value.trim();
        
        this.showLoading();
        try {
            const data = await this.fetchData(suburb);
            this.displayData(data);
        } catch (error) {
            this.showError('Search error: ' + error.message);
        } finally {
            this.hideLoading();
        }
    }

    async fetchData(suburb) {
        const url = suburb ? `/api/properties?suburb=${encodeURIComponent(suburb)}` : '/api/properties';
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        return await response.json();
    }

    displayData(data) {
        this.currentData = data;
        const dashboard = document.getElementById('dashboard');
        
        if (data.error) {
            this.showError(data.error);
            return;
        }

        dashboard.innerHTML = this.generateDashboardHTML(data);
        this.initializeCharts(data);
    }

    generateDashboardHTML(data) {
        return `
            <div class="card">
                <div class="card-header">
                    <div class="card-icon">
                        <i class="fas fa-home"></i>
                    </div>
                    <div>
                        <div class="card-title">Total Properties</div>
                    </div>
                </div>
                <div class="stat-value">${data.total_properties || 0}</div>
                <div class="stat-label">Total properties available</div>
            </div>

            <div class="card">
                <div class="card-header">
                    <div class="card-icon">
                        <i class="fas fa-dollar-sign"></i>
                    </div>
                    <div>
                        <div class="card-title">Average Price</div>
                    </div>
                </div>
                <div class="stat-value">$${this.formatNumber(data.average_price || 0)}</div>
                <div class="stat-label">Average property price</div>
            </div>

            <div class="card">
                <div class="card-header">
                    <div class="card-icon">
                        <i class="fas fa-chart-line"></i>
                    </div>
                    <div>
                        <div class="card-title">Median Price</div>
                    </div>
                </div>
                <div class="stat-value">$${this.formatNumber(data.median_price || 0)}</div>
                <div class="stat-label">Median property price</div>
            </div>

            <div class="card">
                <div class="card-header">
                    <div class="card-icon">
                        <i class="fas fa-chart-pie"></i>
                    </div>
                    <div>
                        <div class="card-title">Property Types</div>
                    </div>
                </div>
                <div class="chart-container">
                    <canvas id="propertyTypesChart"></canvas>
                </div>
            </div>

            <div class="card">
                <div class="card-header">
                    <div class="card-icon">
                        <i class="fas fa-chart-bar"></i>
                    </div>
                    <div>
                        <div class="card-title">Price Ranges</div>
                    </div>
                </div>
                <div class="chart-container">
                    <canvas id="priceRangesChart"></canvas>
                </div>
            </div>

            <div class="card">
                <div class="card-header">
                    <div class="card-icon">
                        <i class="fas fa-bed"></i>
                    </div>
                    <div>
                        <div class="card-title">Bedrooms Distribution</div>
                    </div>
                </div>
                <div class="chart-container">
                    <canvas id="bedroomsChart"></canvas>
                </div>
            </div>
        `;
    }

    initializeCharts(data) {
        // Property types chart
        this.createPropertyTypesChart(data.property_types || {});
        
        // Price ranges chart
        this.createPriceRangesChart(data.price_ranges || {});
        
        // Bedrooms chart
        this.createBedroomsChart(data.bedrooms_distribution || {});
    }

    createPropertyTypesChart(propertyTypes) {
        const ctx = document.getElementById('propertyTypesChart');
        if (!ctx) return;

        const labels = Object.keys(propertyTypes);
        const values = Object.values(propertyTypes);
        const colors = this.generateColors(labels.length);

        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: values,
                    backgroundColor: colors,
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }

    createPriceRangesChart(priceRanges) {
        const ctx = document.getElementById('priceRangesChart');
        if (!ctx) return;

        const labels = Object.keys(priceRanges);
        const values = Object.values(priceRanges);

        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Number of Properties',
                    data: values,
                    backgroundColor: 'rgba(102, 126, 234, 0.8)',
                    borderColor: 'rgba(102, 126, 234, 1)',
                    borderWidth: 2,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });
    }

    createBedroomsChart(bedroomsData) {
        const ctx = document.getElementById('bedroomsChart');
        if (!ctx) return;

        const labels = Object.keys(bedroomsData).sort((a, b) => parseInt(a) - parseInt(b));
        const values = labels.map(label => bedroomsData[label]);

        new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels.map(label => `${label} bedrooms`),
                datasets: [{
                    label: 'Number of Properties',
                    data: values,
                    borderColor: 'rgba(102, 126, 234, 1)',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: 'rgba(102, 126, 234, 1)',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });
    }

    generateColors(count) {
        const colors = [
            '#667eea', '#764ba2', '#f093fb', '#f5576c',
            '#4facfe', '#00f2fe', '#43e97b', '#38f9d7',
            '#ffecd2', '#fcb69f', '#a8edea', '#fed6e3'
        ];
        
        const result = [];
        for (let i = 0; i < count; i++) {
            result.push(colors[i % colors.length]);
        }
        return result;
    }

    formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toLocaleString();
    }

    showLoading() {
        document.getElementById('loading').style.display = 'block';
        document.getElementById('dashboard').style.display = 'none';
    }

    hideLoading() {
        document.getElementById('loading').style.display = 'none';
        document.getElementById('dashboard').style.display = 'grid';
    }

    showError(message) {
        const dashboard = document.getElementById('dashboard');
        dashboard.innerHTML = `
            <div class="error">
                <i class="fas fa-exclamation-triangle"></i>
                ${message}
            </div>
        `;
        this.hideLoading();
    }
}

// Initialize dashboard when page loads
document.addEventListener('DOMContentLoaded', () => {
    new PropertyDashboard();
});

// Additional utilities
class DataVisualizer {
    static createTooltip(element, content) {
        const tooltip = document.createElement('div');
        tooltip.className = 'tooltip';
        tooltip.innerHTML = content;
        tooltip.style.cssText = `
            position: absolute;
            background: rgba(0,0,0,0.8);
            color: white;
            padding: 10px;
            border-radius: 5px;
            font-size: 12px;
            z-index: 1000;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.3s;
        `;
        
        document.body.appendChild(tooltip);
        
        element.addEventListener('mouseenter', (e) => {
            tooltip.style.left = e.pageX + 10 + 'px';
            tooltip.style.top = e.pageY - 10 + 'px';
            tooltip.style.opacity = '1';
        });
        
        element.addEventListener('mouseleave', () => {
            tooltip.style.opacity = '0';
        });
        
        element.addEventListener('mousemove', (e) => {
            tooltip.style.left = e.pageX + 10 + 'px';
            tooltip.style.top = e.pageY - 10 + 'px';
        });
    }
}

// Export for use in other modules
window.PropertyDashboard = PropertyDashboard;
window.DataVisualizer = DataVisualizer;
