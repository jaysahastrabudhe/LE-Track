import requests
import sys
import json
from datetime import datetime

class YouTubeAPITester:
    def __init__(self, base_url="https://subcount-tracker.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.channel_id = None
        self.results = []

    def log_result(self, test_name, success, details=""):
        """Log test result"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        self.results.append(result)
        
        if success:
            print(f"✅ {test_name}: PASSED")
            if details:
                print(f"   Details: {details}")
        else:
            print(f"❌ {test_name}: FAILED")
            if details:
                print(f"   Error: {details}")

    def run_test(self, name, method, endpoint, expected_status, params=None, data=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, params=params, timeout=30)

            print(f"   Status Code: {response.status_code}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                try:
                    response_data = response.json()
                    self.log_result(name, True, f"Response received with {len(str(response_data))} characters")
                    return True, response_data
                except:
                    self.log_result(name, True, "Response received (non-JSON)")
                    return True, {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json()
                    error_msg += f" - {error_detail}"
                except:
                    error_msg += f" - {response.text[:200]}"
                self.log_result(name, False, error_msg)
                return False, {}

        except requests.exceptions.Timeout:
            error_msg = "Request timeout (30s)"
            self.log_result(name, False, error_msg)
            print(f"❌ Failed - {error_msg}")
            return False, {}
        except Exception as e:
            error_msg = f"Request error: {str(e)}"
            self.log_result(name, False, error_msg)
            print(f"❌ Failed - {error_msg}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        success, response = self.run_test(
            "Root API Endpoint",
            "GET",
            "",
            200
        )
        return success

    def test_channel_by_handle(self):
        """Test getting channel info by handle"""
        success, response = self.run_test(
            "Get Channel by Handle (@lets_enterprise)",
            "GET",
            "youtube/channel-by-handle",
            200,
            params={"handle": "lets_enterprise"}
        )
        
        if success and response:
            # Validate response structure
            required_fields = ["channel_id", "channel_title", "channel_thumbnail"]
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                self.log_result("Channel Response Validation", False, f"Missing fields: {missing_fields}")
                return False
            
            self.channel_id = response.get("channel_id")
            print(f"   Channel ID: {self.channel_id}")
            print(f"   Channel Title: {response.get('channel_title')}")
            
            # Validate channel title contains "Let's Enterprise"
            if "Let's Enterprise" not in response.get("channel_title", ""):
                self.log_result("Channel Title Validation", False, f"Expected 'Let's Enterprise', got '{response.get('channel_title')}'")
                return False
            
            self.log_result("Channel Response Validation", True, "All required fields present")
            return True
        
        return success

    def test_channel_stats(self):
        """Test getting channel statistics"""
        if not self.channel_id:
            self.log_result("Channel Stats Test", False, "No channel ID available from previous test")
            return False
        
        success, response = self.run_test(
            "Get Channel Statistics",
            "GET",
            f"youtube/stats/{self.channel_id}",
            200
        )
        
        if success and response:
            # Validate response structure
            required_fields = ["channel_id", "channel_title", "subscriber_count", "view_count", "video_count"]
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                self.log_result("Stats Response Validation", False, f"Missing fields: {missing_fields}")
                return False
            
            # Validate data types and ranges
            subscriber_count = response.get("subscriber_count", 0)
            view_count = response.get("view_count", 0)
            video_count = response.get("video_count", 0)
            
            print(f"   Subscribers: {subscriber_count:,}")
            print(f"   Views: {view_count:,}")
            print(f"   Videos: {video_count:,}")
            
            # Basic validation - these should be positive numbers
            if subscriber_count < 0 or view_count < 0 or video_count < 0:
                self.log_result("Stats Data Validation", False, "Negative values found in stats")
                return False
            
            # Check if subscriber count is around expected value (878 as mentioned)
            if subscriber_count < 800 or subscriber_count > 1000:
                print(f"   Warning: Subscriber count {subscriber_count} seems outside expected range (800-1000)")
            
            self.log_result("Stats Response Validation", True, f"Subs: {subscriber_count:,}, Views: {view_count:,}, Videos: {video_count:,}")
            return True
        
        return success

    def test_milestone_recording(self):
        """Test milestone recording"""
        if not self.channel_id:
            self.log_result("Milestone Recording Test", False, "No channel ID available")
            return False
        
        # Test recording a milestone
        test_milestone = 1000
        test_subscriber_count = 1000
        
        success, response = self.run_test(
            "Record Milestone",
            "POST",
            "youtube/milestone",
            200,
            params={
                "channel_id": self.channel_id,
                "milestone": test_milestone,
                "subscriber_count": test_subscriber_count
            }
        )
        
        if success and response:
            if "message" in response and "milestone" in response:
                self.log_result("Milestone Recording Validation", True, f"Milestone {test_milestone} recorded")
                return True
            else:
                self.log_result("Milestone Recording Validation", False, "Invalid response format")
                return False
        
        return success

    def test_get_milestones(self):
        """Test getting milestones for a channel"""
        if not self.channel_id:
            self.log_result("Get Milestones Test", False, "No channel ID available")
            return False
        
        success, response = self.run_test(
            "Get Channel Milestones",
            "GET",
            f"youtube/milestones/{self.channel_id}",
            200
        )
        
        if success and response:
            if "milestones" in response:
                milestones = response["milestones"]
                print(f"   Found {len(milestones)} milestones")
                self.log_result("Milestones Response Validation", True, f"{len(milestones)} milestones found")
                return True
            else:
                self.log_result("Milestones Response Validation", False, "Missing 'milestones' field")
                return False
        
        return success

    def test_invalid_channel_handle(self):
        """Test with invalid channel handle"""
        success, response = self.run_test(
            "Invalid Channel Handle",
            "GET",
            "youtube/channel-by-handle",
            404,
            params={"handle": "nonexistent_channel_12345"}
        )
        return success

    def test_invalid_channel_stats(self):
        """Test with invalid channel ID"""
        success, response = self.run_test(
            "Invalid Channel ID Stats",
            "GET",
            "youtube/stats/invalid_channel_id_12345",
            404
        )
        return success

    def run_all_tests(self):
        """Run all tests"""
        print("🚀 Starting YouTube API Backend Tests")
        print(f"📡 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test sequence
        tests = [
            self.test_root_endpoint,
            self.test_channel_by_handle,
            self.test_channel_stats,
            self.test_milestone_recording,
            self.test_get_milestones,
            self.test_invalid_channel_handle,
            self.test_invalid_channel_stats
        ]
        
        for test in tests:
            try:
                test()
            except Exception as e:
                print(f"❌ Test {test.__name__} crashed: {str(e)}")
                self.log_result(test.__name__, False, f"Test crashed: {str(e)}")
        
        # Print summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")
        
        # Save detailed results
        with open('/app/backend_test_results.json', 'w') as f:
            json.dump({
                "summary": {
                    "total_tests": self.tests_run,
                    "passed_tests": self.tests_passed,
                    "failed_tests": self.tests_run - self.tests_passed,
                    "success_rate": (self.tests_passed/self.tests_run*100) if self.tests_run > 0 else 0
                },
                "results": self.results,
                "channel_id": self.channel_id
            }, f, indent=2)
        
        return self.tests_passed == self.tests_run

def main():
    tester = YouTubeAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())