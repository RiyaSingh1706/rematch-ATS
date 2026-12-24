import os

# Set before the app loads, so tests never read or use the real keys in .env.
os.environ["INTERNAL_API_KEY"] = "test-internal-key-that-is-long-enough"
os.environ["GEMINI_API_KEY"] = "test-gemini-key"
