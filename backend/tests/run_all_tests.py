import os
import sys
import unittest
import time

# Ensure UTF-8 output on Windows console
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

test_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.dirname(test_dir)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

def run_suite():
    print("=" * 70)
    print("STYLEMEUP — AI WARDROBE INTELLIGENCE COMPREHENSIVE TEST SUITE")
    print("=" * 70)
    print(f"Test Directory: {test_dir}\n")

    loader = unittest.TestLoader()
    suite = loader.discover(start_dir=test_dir, pattern="test_*.py")

    start_time = time.time()
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    elapsed = time.time() - start_time

    print("\n" + "=" * 70)
    print("TEST EXECUTION SUMMARY")
    print("=" * 70)
    print(f"Total Tests Run : {result.testsRun}")
    print(f"Passed          : {result.testsRun - len(result.failures) - len(result.errors)}")
    print(f"Failed          : {len(result.failures)}")
    print(f"Errors          : {len(result.errors)}")
    print(f"Skipped         : {len(result.skipped)}")
    print(f"Execution Time  : {elapsed:.2f} seconds")
    print("=" * 70)

    if result.wasSuccessful():
        print("[SUCCESS] ALL UNIT AND INTEGRATION TESTS PASSED SUCCESSFULLY!\n")
        return 0
    else:
        print("[FAILURE] SOME TESTS FAILED. PLEASE REVIEW TRACEBACKS ABOVE.\n")
        return 1

if __name__ == "__main__":
    exit_code = run_suite()
    sys.exit(exit_code)
