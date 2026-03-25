"""
CSV Processor using Python + LangChain pipeline.
Sanitizes customer data and returns clean, not-clean, and duplicate arrays.
"""
import pandas as pd
import re
from typing import Dict, List, Any, Optional, Tuple
from io import StringIO

try:
    import phonenumbers
    HAS_PHONENUMBERS = True
except ImportError:
    HAS_PHONENUMBERS = False


def normalize_phone(phone_val: Any) -> Optional[str]:
    """Normalize phone number to E.164 format. Returns None if invalid."""
    if phone_val is None:
        return None
    try:
        if pd.isna(phone_val):
            return None
    except (TypeError, ValueError):
        pass

    phone_str = str(phone_val).strip()
    if not phone_str or phone_str.lower() in ('nan', 'none', ''):
        return None

    if HAS_PHONENUMBERS:
        try:
            parsed = phonenumbers.parse(phone_str, "US")
            if phonenumbers.is_valid_number(parsed):
                return phonenumbers.format_number(parsed, phonenumbers.PhoneNumberFormat.E164)
        except Exception:
            pass
        return None
    else:
        # Fallback regex for US numbers
        digits = re.sub(r'\D', '', phone_str)
        if len(digits) == 10:
            return f"+1{digits}"
        elif len(digits) == 11 and digits.startswith('1'):
            return f"+{digits}"
        return None


def is_valid_name(first_name: Any, last_name: Any) -> bool:
    """Check that at least one name field is non-empty."""
    def clean(v):
        if v is None:
            return ""
        try:
            if pd.isna(v):
                return ""
        except (TypeError, ValueError):
            pass
        return str(v).strip()

    return bool(clean(first_name) or clean(last_name))


def safe_val(val: Any) -> Any:
    """Convert NaN/NA to None for JSON serialization."""
    if val is None:
        return None
    try:
        if pd.isna(val):
            return None
    except (TypeError, ValueError):
        pass
    # Convert numpy types to Python native
    if hasattr(val, 'item'):
        return val.item()
    return val


def row_to_dict(row: pd.Series, skip_internal: bool = True) -> Dict[str, Any]:
    """Convert a DataFrame row to a JSON-serializable dict."""
    result = {}
    for col, val in row.items():
        if skip_internal and str(col).startswith('_'):
            continue
        result[str(col)] = safe_val(val)
    return result


def process_csv(csv_text: str) -> Dict[str, Any]:
    """
    Process CSV data through validation pipeline.

    Returns:
        {
            clean: [records with valid name + phone],
            notClean: [records missing name or invalid phone],
            duplicates: [records sharing phone or email with others],
            stats: {total, clean, notClean, duplicates}
        }
    """
    try:
        df = pd.read_csv(StringIO(csv_text))
    except Exception as e:
        raise ValueError(f"Invalid CSV format: {str(e)}")

    # Normalize column names
    df.columns = df.columns.str.strip()

    # Add internal normalized phone column
    if 'Phone Number' in df.columns:
        df['_norm_phone'] = df['Phone Number'].apply(normalize_phone)
    else:
        df['_norm_phone'] = None

    # ── Step 1: Detect duplicates ──────────────────────────────────────────
    duplicate_indices: set = set()
    dup_details: Dict[int, List[Dict]] = {}  # index → list of dup reasons

    def add_dup(idx: int, field: str, value: str, matching_ids: List[str]):
        duplicate_indices.add(idx)
        if idx not in dup_details:
            dup_details[idx] = []
        # Only add unique field entries
        existing_fields = {d['field'] for d in dup_details[idx]}
        if field not in existing_fields:
            dup_details[idx].append({
                'field': field,
                'value': value,
                'matchingIds': matching_ids
            })

    ref_col = 'Reference ID' if 'Reference ID' in df.columns else None

    def get_ref_id(i: int) -> str:
        if ref_col:
            val = safe_val(df.loc[i, ref_col])
            if val is not None:
                return str(val)
        return f"row_{i}"

    # Phone duplicates
    phone_valid = df[df['_norm_phone'].notna()]
    for phone, group in phone_valid.groupby('_norm_phone'):
        if len(group) > 1:
            idxs = list(group.index)
            for idx in idxs:
                others = [get_ref_id(i) for i in idxs if i != idx]
                add_dup(idx, 'Phone Number', str(phone), others)

    # Email duplicates
    if 'Email Address' in df.columns:
        email_valid = df[
            df['Email Address'].notna() &
            (df['Email Address'].astype(str).str.strip() != '') &
            (df['Email Address'].astype(str).str.lower() != 'nan')
        ]
        for email, group in email_valid.groupby('Email Address'):
            if len(group) > 1:
                idxs = list(group.index)
                for idx in idxs:
                    others = [get_ref_id(i) for i in idxs if i != idx]
                    add_dup(idx, 'Email Address', str(email), others)

    # ── Step 2: Classify non-duplicate records ─────────────────────────────
    clean: List[Dict] = []
    not_clean: List[Dict] = []
    duplicates: List[Dict] = []

    for idx, row in df.iterrows():
        record = row_to_dict(row, skip_internal=True)

        # Assign stable _id
        record['_id'] = get_ref_id(idx)

        if idx in duplicate_indices:
            info = dup_details.get(idx, [])
            record['_duplicateInfo'] = info
            record['_duplicateFields'] = list({d['field'] for d in info})
            duplicates.append(record)
            continue

        norm_phone = df.loc[idx, '_norm_phone']
        has_phone = norm_phone is not None

        first = row.get('First Name', '') if 'First Name' in row.index else ''
        last = row.get('Last Name', '') if 'Last Name' in row.index else ''
        has_name = is_valid_name(first, last)

        if has_phone and has_name:
            record['_normalizedPhone'] = norm_phone
            clean.append(record)
        else:
            issues = []
            if not has_name:
                issues.append('Missing name (First Name and Last Name are both empty)')
            if not has_phone:
                issues.append('Missing or invalid phone number')
            record['_validationIssues'] = issues
            not_clean.append(record)

    return {
        'clean': clean,
        'notClean': not_clean,
        'duplicates': duplicates,
        'stats': {
            'total': len(df),
            'clean': len(clean),
            'notClean': len(not_clean),
            'duplicates': len(duplicates),
        }
    }
