import requests
import sys
import json
from datetime import datetime

class SmartServePOSAPITester:
    def __init__(self, base_url="https://dine-analytics-5.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.session = requests.Session()
        
        # Test data storage
        self.test_table_id = None
        self.test_order_id = None
        self.test_product_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, cookies=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {method} {url}")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and len(str(response_data)) < 200:
                        print(f"   Response: {response_data}")
                    elif isinstance(response_data, list):
                        print(f"   Response: List with {len(response_data)} items")
                except:
                    print(f"   Response: {response.text[:100]}...")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")

            return success, response.json() if response.text and response.text.strip() else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API", "GET", "", 200)

    def test_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@smartserve.com", "password": "admin123"}
        )
        if success and 'id' in response:
            self.user_id = response['id']
            print(f"   Logged in as: {response.get('name', 'Unknown')} ({response.get('role', 'Unknown')})")
            return True
        return False

    def test_get_me(self):
        """Test get current user"""
        return self.run_test("Get Current User", "GET", "auth/me", 200)

    def test_products_endpoints(self):
        """Test products CRUD operations"""
        print("\n📦 Testing Products Endpoints...")
        
        # Get all products
        success, products = self.run_test("Get All Products", "GET", "products", 200)
        if success and products:
            self.test_product_id = products[0].get('id')
            print(f"   Found {len(products)} products")
        
        # Get categories
        self.run_test("Get Categories", "GET", "products/categories", 200)
        
        # Get specific product
        if self.test_product_id:
            self.run_test("Get Product by ID", "GET", f"products/{self.test_product_id}", 200)
        
        # Create new product
        new_product = {
            "name": "Test Burger",
            "category": "Test",
            "price": 15.99,
            "description": "Test product for API testing",
            "is_available": True
        }
        success, created = self.run_test("Create Product", "POST", "products", 200, new_product)
        if success and 'id' in created:
            test_product_id = created['id']
            
            # Update product
            update_data = {"price": 16.99, "description": "Updated test product"}
            self.run_test("Update Product", "PUT", f"products/{test_product_id}", 200, update_data)
            
            # Delete product
            self.run_test("Delete Product", "DELETE", f"products/{test_product_id}", 200)

    def test_tables_endpoints(self):
        """Test tables CRUD operations"""
        print("\n🪑 Testing Tables Endpoints...")
        
        # Get all tables
        success, tables = self.run_test("Get All Tables", "GET", "tables", 200)
        if success and tables:
            self.test_table_id = tables[0].get('id')
            print(f"   Found {len(tables)} tables")
        
        # Get specific table
        if self.test_table_id:
            self.run_test("Get Table by ID", "GET", f"tables/{self.test_table_id}", 200)
        
        # Create new table
        new_table = {"table_number": 99, "seats": 4}
        success, created = self.run_test("Create Table", "POST", "tables", 200, new_table)
        if success and 'id' in created:
            test_table_id = created['id']
            
            # Update table
            update_data = {"seats": 6}
            self.run_test("Update Table", "PUT", f"tables/{test_table_id}", 200, update_data)
            
            # Delete table
            self.run_test("Delete Table", "DELETE", f"tables/{test_table_id}", 200)

    def test_orders_endpoints(self):
        """Test orders CRUD operations"""
        print("\n📋 Testing Orders Endpoints...")
        
        # Get all orders
        success, orders = self.run_test("Get All Orders", "GET", "orders", 200)
        if success:
            print(f"   Found {len(orders)} orders")
        
        # Create new order (need table and product)
        if self.test_table_id and self.test_product_id:
            new_order = {
                "table_id": self.test_table_id,
                "items": [{
                    "product_id": self.test_product_id,
                    "product_name": "Test Item",
                    "quantity": 2,
                    "unit_price": 12.99,
                    "variants": [],
                    "notes": "Test order"
                }]
            }
            success, created = self.run_test("Create Order", "POST", "orders", 200, new_order)
            if success and 'id' in created:
                self.test_order_id = created['id']
                print(f"   Created order: {self.test_order_id}")
                
                # Get specific order
                self.run_test("Get Order by ID", "GET", f"orders/{self.test_order_id}", 200)
                
                # Update order status
                self.run_test("Update Order Status", "PUT", f"orders/{self.test_order_id}/status", 200, {"status": "sent"})
                
                # Add item to order
                new_item = {
                    "product_id": self.test_product_id,
                    "product_name": "Additional Item",
                    "quantity": 1,
                    "unit_price": 5.99
                }
                self.run_test("Add Order Item", "POST", f"orders/{self.test_order_id}/items", 200, new_item)

    def test_kitchen_endpoints(self):
        """Test kitchen endpoints"""
        print("\n👨‍🍳 Testing Kitchen Endpoints...")
        
        # Get kitchen orders
        self.run_test("Get Kitchen Orders", "GET", "kitchen/orders", 200)
        
        # Update kitchen order status (if we have a test order)
        if self.test_order_id:
            self.run_test("Update Kitchen Order Status", "PUT", f"kitchen/orders/{self.test_order_id}/status", 200, {"status": "preparing"})

    def test_payments_endpoints(self):
        """Test payment endpoints"""
        print("\n💳 Testing Payment Endpoints...")
        
        # Process cash payment (if we have a test order)
        if self.test_order_id:
            payment_data = {
                "order_id": self.test_order_id,
                "method": "cash",
                "amount": 25.98
            }
            self.run_test("Process Cash Payment", "POST", "payments/process", 200, payment_data)
            
            # Generate UPI QR
            self.run_test("Generate UPI QR", "GET", f"payments/generate-qr/{self.test_order_id}", 200)

    def test_reports_endpoints(self):
        """Test reports endpoints"""
        print("\n📊 Testing Reports Endpoints...")
        
        # Get reports summary
        self.run_test("Get Reports Summary", "GET", "reports/summary", 200)
        self.run_test("Get Reports Summary (Week)", "GET", "reports/summary?period=week", 200)
        
        # Get sales trend
        self.run_test("Get Sales Trend", "GET", "reports/sales-trend?days=7", 200)
        
        # Get top products
        self.run_test("Get Top Products", "GET", "reports/top-products?limit=5", 200)
        
        # Get peak hours
        self.run_test("Get Peak Hours", "GET", "reports/peak-hours", 200)

    def test_ai_endpoints(self):
        """Test AI endpoints"""
        print("\n🤖 Testing AI Endpoints...")
        
        # Get AI insights
        self.run_test("Get AI Insights", "GET", "ai/insights", 200)
        
        # Get sales prediction
        self.run_test("Get Sales Prediction", "GET", "ai/predict-sales", 200)
        
        # Get anomalies
        self.run_test("Get Anomalies", "GET", "ai/anomalies", 200)
        
        # Get recommendations (if we have a test order)
        if self.test_order_id:
            self.run_test("Get AI Recommendations", "GET", f"ai/recommendations/{self.test_order_id}", 200)

    def test_customer_display_apis(self):
        """Test Customer Display specific APIs"""
        print("\n📺 Testing Customer Display APIs...")
        
        # Test customer recommendations API
        success, recommendations = self.run_test("Get Customer Recommendations", "GET", "ai/customer-recommendations", 200)
        if success and isinstance(recommendations, dict):
            recs = recommendations.get('recommendations', [])
            print(f"   Found {len(recs)} recommendations")
            if recs:
                print(f"   Sample recommendation: {recs[0].get('name', 'Unknown')}")
        
        # Test today's specials API
        success, specials = self.run_test("Get Today's Specials", "GET", "ai/todays-specials", 200)
        if success and isinstance(specials, dict):
            specials_list = specials.get('specials', [])
            print(f"   Found {len(specials_list)} specials")
            if specials_list:
                special = specials_list[0]
                print(f"   Sample special: {special.get('name', 'Unknown')} - {special.get('discount_percent', 0)}% off")
        
        # Test wait time prediction API (if we have a test order)
        if self.test_order_id:
            success, wait_time = self.run_test("Get AI Wait Time Prediction", "GET", f"ai/wait-time/{self.test_order_id}", 200)
            if success and isinstance(wait_time, dict):
                print(f"   Estimated wait time: {wait_time.get('estimated_minutes', 'Unknown')} minutes")
                print(f"   Orders ahead: {wait_time.get('orders_ahead', 'Unknown')}")
                print(f"   Status: {wait_time.get('status_message', 'Unknown')}")
        else:
            print("   ⚠️  No test order available for wait time prediction test")

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        print("\n🔐 Testing Auth Endpoints...")
        
        # Test registration
        test_user = {
            "name": "Test User",
            "email": f"test_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "testpass123"
        }
        self.run_test("User Registration", "POST", "auth/register", 200, test_user)
        
        # Test logout
        self.run_test("User Logout", "POST", "auth/logout", 200)

def main():
    print("🚀 Starting SmartServe POS API Tests...")
    print("=" * 60)
    
    tester = SmartServePOSAPITester()
    
    # Test sequence
    try:
        # Basic connectivity
        tester.test_root_endpoint()
        
        # Authentication
        if not tester.test_login():
            print("❌ Login failed, stopping tests")
            return 1
        
        tester.test_get_me()
        
        # Core functionality
        tester.test_products_endpoints()
        tester.test_tables_endpoints()
        tester.test_orders_endpoints()
        tester.test_kitchen_endpoints()
        tester.test_payments_endpoints()
        tester.test_reports_endpoints()
        tester.test_ai_endpoints()
        tester.test_customer_display_apis()
        tester.test_auth_endpoints()
        
    except Exception as e:
        print(f"\n💥 Test execution failed: {str(e)}")
        return 1
    
    # Print results
    print("\n" + "=" * 60)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        failed = tester.tests_run - tester.tests_passed
        print(f"⚠️  {failed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())