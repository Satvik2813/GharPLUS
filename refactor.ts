import fs from 'fs';
import path from 'path';

const replacements = [
  { from: /bg-\[\#0A0A0A\]/g, to: 'bg-background' },
  { from: /bg-\[\#1C1C1E\]/g, to: 'bg-card' },
  { from: /border-\[\#3A3A3C\]/g, to: 'border-border' },
  { from: /text-\[\#AAAAAA\]/g, to: 'text-muted-foreground' },
  { from: /text-\[\#555555\]/g, to: 'text-muted-foreground' },
  { from: /bg-\[\#E67E22\]/g, to: 'bg-primary' },
  { from: /border-\[\#E67E22\]/g, to: 'border-primary' },
  { from: /text-\[\#E67E22\]/g, to: 'text-primary' },
  { from: /bg-\[\#B22222\]/g, to: 'bg-secondary' },
  { from: /border-\[\#B22222\]/g, to: 'border-secondary' },
  { from: /text-\[\#B22222\]/g, to: 'text-secondary' },
  { from: /bg-\[\#3A3A3C\]/g, to: 'bg-muted' },
  { from: /text-white/g, to: 'text-foreground' },
  { from: /text-black/g, to: 'text-background' },
  // specific fixes for buttons or selection
  { from: /selection:bg-\[\#E67E22\]/g, to: 'selection:bg-primary' },
  { from: /selection:text-black/g, to: 'selection:text-primary-foreground' },
];

function processDirectory(dir: string) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      let original = content;
      for (const { from, to } of replacements) {
        content = content.replace(from, to);
      }
      
      // Fix text-foreground inside buttons that should be white or black
      // e.g., Primary button text should be primary-foreground
      content = content.replace(/bg-primary text-foreground/g, 'bg-primary text-primary-foreground');
      content = content.replace(/bg-primary text-background/g, 'bg-primary text-primary-foreground');
      content = content.replace(/bg-secondary text-foreground/g, 'bg-secondary text-secondary-foreground');
      
      if (content !== original) {
        fs.writeFileSync(fullPath, content);
        console.log(`Updated ${fullPath}`);
      }
    }
  }
}

processDirectory(path.join(process.cwd(), 'src'));
