# create_context.py

import os

# --- Configuration ---

# The name of the file that will be generated.
OUTPUT_FILENAME = "project_context.txt"

# The root directory to start scanning from. "." means the current directory.
ROOT_DIR = "."

# Directories to completely ignore.
IGNORE_DIRS = {
    "node_modules",
    ".svelte-kit",
    "build",
    "dist",
    ".git",
    "__pycache__",
    ".vscode",
}

# Specific files to ignore by name.
IGNORE_FILES = {
    "package-lock.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    ".DS_Store",
    "logger.py",
    OUTPUT_FILENAME # Ignore the output file itself
}

# File extensions to ignore. Add any other binary or irrelevant file types.
IGNORE_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".gif", ".bmp", ".ico", ".svg",
    ".woff", ".woff2", ".eot", ".ttf", ".otf",
    ".mp4", ".mov", ".avi",
    ".zip", ".gz", ".tar",
}

def create_project_context():
    """
    Scans the project directory and concatenates the content of all relevant files
    into a single text file.
    """
    # Open the output file in write mode with UTF-8 encoding
    try:
        with open(OUTPUT_FILENAME, "w", encoding="utf-8") as outfile:
            # Walk through the directory tree
            for dirpath, dirnames, filenames in os.walk(ROOT_DIR):
                
                # --- Prune Ignored Directories ---
                # Modify dirnames in-place to prevent os.walk from descending into them.
                dirnames[:] = [d for d in dirnames if d not in IGNORE_DIRS]

                # --- Process Files ---
                for filename in filenames:
                    # Check if the file should be ignored
                    if filename in IGNORE_FILES:
                        continue
                    
                    # Check if the file extension should be ignored
                    if os.path.splitext(filename)[1].lower() in IGNORE_EXTENSIONS:
                        continue

                    # Construct the full file path
                    full_path = os.path.join(dirpath, filename)
                    
                    try:
                        # Open and read the content of the current file
                        with open(full_path, "r", encoding="utf-8", errors="ignore") as infile:
                            content = infile.read()
                        
                        # Write the header and content to the output file
                        outfile.write("=" * 80 + "\n")
                        outfile.write(f"--- File: {full_path}\n")
                        outfile.write("=" * 80 + "\n\n")
                        outfile.write(content)
                        outfile.write("\n\n\n") # Add some space between files

                    except Exception as e:
                        # If a file can't be read for any reason, print a message and continue
                        print(f"Could not read file {full_path}: {e}")

        print(f"✅ Project context successfully created in '{OUTPUT_FILENAME}'")

    except IOError as e:
        print(f"Error writing to file {OUTPUT_FILENAME}: {e}")

if __name__ == "__main__":
    create_project_context()
