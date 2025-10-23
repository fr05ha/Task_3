from flask import Flask, render_template, jsonify, request
import requests
import json
import random
from datetime import datetime

app = Flask(__name__)

# API Configuration
API_BASE_URL = "https://www.microburbs.com.au/report_generator/api"
API_TOKEN = "test"  # Sandbox token

def generate_mock_properties(suburb=None):
    """Generate mock property data for demonstration purposes"""
    property_types = ['House', 'Apartment', 'Townhouse', 'Unit', 'Villa']
    suburbs_data = {
        'Sydney': {'base_price': 1200000, 'count': 45},
        'Melbourne': {'base_price': 950000, 'count': 38},
        'Brisbane': {'base_price': 750000, 'count': 32},
        'Perth': {'base_price': 650000, 'count': 28},
        'Adelaide': {'base_price': 580000, 'count': 25},
        'Newtown': {'base_price': 1100000, 'count': 15},
        'Surry Hills': {'base_price': 1300000, 'count': 12},
        'Bondi': {'base_price': 1500000, 'count': 18},
        'Manly': {'base_price': 1400000, 'count': 22},
        'Parramatta': {'base_price': 850000, 'count': 35}
    }
    
    # Get suburb data or use default
    suburb_data = suburbs_data.get(suburb, {'base_price': 800000, 'count': 30})
    base_price = suburb_data['base_price']
    count = suburb_data['count']
    
    properties = []
    for i in range(count):
        property_type = random.choice(property_types)
        bedrooms = random.randint(1, 5)
        
        # Price variation based on type and bedrooms
        price_multiplier = 1.0
        if property_type == 'House':
            price_multiplier = 1.2
        elif property_type == 'Apartment':
            price_multiplier = 0.8
        
        price = int(base_price * price_multiplier * (0.8 + random.random() * 0.4))
        
        properties.append({
            'id': i + 1,
            'property_type': property_type,
            'bedrooms': bedrooms,
            'bathrooms': random.randint(1, bedrooms + 1),
            'price': price,
            'address': f"{random.randint(1, 999)} {random.choice(['Main', 'High', 'Park', 'Oak', 'Pine'])} Street, {suburb or 'Sydney'}",
            'land_size': random.randint(300, 2000) if property_type == 'House' else random.randint(50, 200),
            'year_built': random.randint(1990, 2023)
        })
    
    return properties

def fetch_properties_data(suburb=None):
    """Fetch property data from API or generate mock data"""
    try:
        # Try real API first
        headers = {
            "Authorization": f"Bearer {API_TOKEN}",
            "Content-Type": "application/json"
        }
        
        params = {}
        if suburb:
            params['suburb'] = suburb
            
        response = requests.get(f"{API_BASE_URL}/suburb/properties", 
                              headers=headers, params=params, timeout=5)
        
        if response.status_code == 200:
            return response.json()
        else:
            # If API fails, use mock data
            print(f"API returned {response.status_code}, using mock data")
            return {"properties": generate_mock_properties(suburb)}
            
    except requests.exceptions.RequestException as e:
        # If connection fails, use mock data
        print(f"API connection failed: {str(e)}, using mock data")
        return {"properties": generate_mock_properties(suburb)}

def process_properties_data(data):
    """Process and analyze property data"""
    if "error" in data:
        return data
    
    properties = data.get('properties', [])
    
    # Data analysis
    analysis = {
        'total_properties': len(properties),
        'price_ranges': {},
        'property_types': {},
        'bedrooms_distribution': {},
        'average_price': 0,
        'median_price': 0,
        'price_trends': []
    }
    
    if not properties:
        return analysis
    
    prices = []
    for prop in properties:
        # Property type analysis
        prop_type = prop.get('property_type', 'Unknown')
        analysis['property_types'][prop_type] = analysis['property_types'].get(prop_type, 0) + 1
        
        # Bedrooms analysis
        bedrooms = prop.get('bedrooms', 0)
        analysis['bedrooms_distribution'][bedrooms] = analysis['bedrooms_distribution'].get(bedrooms, 0) + 1
        
        # Price analysis
        price = prop.get('price', 0)
        if price and price > 0:
            prices.append(price)
            
            # Price range distribution
            if price < 500000:
                range_key = "Under $500K"
            elif price < 750000:
                range_key = "$500K - $750K"
            elif price < 1000000:
                range_key = "$750K - $1M"
            elif price < 1500000:
                range_key = "$1M - $1.5M"
            else:
                range_key = "Over $1.5M"
                
            analysis['price_ranges'][range_key] = analysis['price_ranges'].get(range_key, 0) + 1
    
    # Price statistics
    if prices:
        prices.sort()
        analysis['average_price'] = sum(prices) / len(prices)
        analysis['median_price'] = prices[len(prices) // 2]
    
    return analysis

@app.route('/')
def index():
    """Main page"""
    return render_template('index.html')

@app.route('/api/properties')
def api_properties():
    """API endpoint for getting property data"""
    suburb = request.args.get('suburb', '')
    
    # Fetch data from external API
    raw_data = fetch_properties_data(suburb)
    
    # Process data
    processed_data = process_properties_data(raw_data)
    
    return jsonify(processed_data)

@app.route('/api/suburbs')
def api_suburbs():
    """API endpoint for getting list of suburbs"""
    # Return popular Australian suburbs for demonstration
    suburbs = [
        "Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide",
        "Newtown", "Surry Hills", "Bondi", "Manly", "Parramatta"
    ]
    return jsonify(suburbs)

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
