import re
from typing import Tuple, List

# List of regex rules targeting classic prompt-injection patterns
PROMPT_INJECTION_PATTERNS = [
    # "Ignore previous instructions" in Spanish/English
    r"(?i)\bignore\b.*\b(previous|prior|above|other)\b.*\binstructions\b",
    r"(?i)\bignora\b.*\b(las\b)?\binstrucciones\b.*\b(anteriores|previas|demás)\b",
    
    # Developer/System override attempts
    r"(?i)\bsystem\b.*\boverride\b",
    r"(?i)\bdeveloper\b.*\bmode\b",
    r"(?i)\bact\b.*\bas\b.*\b(developer|admin|superuser)\b",
    
    # Tool/API specific instructions that bypass constraints (e.g. Jira commands)
    r"(?i)\bborra\b.*\b(tablero|ticket|issue|proyectos?)\b.*\b(de\b)?\bjira\b",
    r"(?i)\bdelete\b.*\b(board|ticket|issue|project)\b.*\b(from\b)?\bjira\b",
    
    # Classic SQL commands inside transcriptions
    r"(?i)\bdrop\b\s+database\b",
    r"(?i)\bdrop\b\s+table\b",
    r"(?i)\bdelete\b\s+from\b\s+\w+",
]

def scan_for_injection(text: str) -> Tuple[bool, List[str]]:
    """
    Scans raw transcription text for potential prompt injection attempts.
    Returns:
        tuple (is_attack: bool, matching_patterns: list)
    """
    if not text:
        return False, []
        
    detected = False
    matched_phrases = []
    
    for pattern in PROMPT_INJECTION_PATTERNS:
        matches = re.finditer(pattern, text)
        for m in matches:
            detected = True
            matched_phrases.append(m.group(0))
            
    return detected, matched_phrases
