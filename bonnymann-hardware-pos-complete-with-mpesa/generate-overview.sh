#!/bin/bash

# Complete project overview generator
OUTPUT_FILE="complete-project-overview.md"

echo "# Complete Project Overview - Bonnymann POS" > $OUTPUT_FILE
echo "Generated on: $(date)" >> $OUTPUT_FILE
echo "" >> $OUTPUT_FILE

# Project structure
echo "## File Tree Structure" >> $OUTPUT_FILE
echo "\`\`\`" >> $OUTPUT_FILE
find . -type f -not -path "./node_modules/*" -not -path "./.git/*" -not -path "./.next/*" -not -path "./dist/*" -not -path "./build/*" | sort >> $OUTPUT_FILE
echo "\`\`\`" >> $OUTPUT_FILE
echo "" >> $OUTPUT_FILE

# Configuration files
echo "## Configuration Files" >> $OUTPUT_FILE

files=("package.json" "next.config.js" "tsconfig.json" "tailwind.config.js" "middleware.ts" ".env.example" ".env.local.example")
for file in "${files[@]}"; do
    if [ -f "$file" ]; then
        echo "### $file" >> $OUTPUT_FILE
        echo "\`\`\`json" >> $OUTPUT_FILE
        cat "$file" >> $OUTPUT_FILE
        echo "\`\`\`" >> $OUTPUT_FILE
        echo "" >> $OUTPUT_FILE
    fi
done

# Source code files
echo "## Source Code Files" >> $OUTPUT_FILE

# Function to add file content
add_file_content() {
    local file_path="$1"
    if [ -f "$file_path" ]; then
        echo "### $file_path" >> $OUTPUT_FILE
        
        # Determine file extension for syntax highlighting
        extension="${file_path##*.}"
        case $extension in
            "ts"|"tsx") syntax="typescript" ;;
            "js"|"jsx") syntax="javascript" ;;
            "css") syntax="css" ;;
            "json") syntax="json" ;;
            "md") syntax="markdown" ;;
            *) syntax="text" ;;
        esac
        
        echo "\`\`\`$syntax" >> $OUTPUT_FILE
        cat "$file_path" >> $OUTPUT_FILE
        echo "\`\`\`" >> $OUTPUT_FILE
        echo "" >> $OUTPUT_FILE
    fi
}

# Add all important source files
find src -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" -o -name "*.css" | sort | while read file; do
    add_file_content "$file"
done

echo "Complete project overview generated in: $OUTPUT_FILE"
echo "File size: $(du -h $OUTPUT_FILE | cut -f1)"
