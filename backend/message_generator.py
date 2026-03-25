"""
AI Marketing Message Generator using LangChain + Claude (claude-opus-4-6).
Generates 3 distinct re-engagement message flavors for win-back campaigns.
"""
import os
import json
import re
from typing import List, Dict, Any, Optional
from datetime import date, datetime

from langchain_anthropic import ChatAnthropic
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.messages import AIMessage


def _parse_date(val: Any) -> Optional[date]:
    """Try to parse a date from various string formats."""
    if val is None:
        return None
    try:
        import pandas as pd
        if pd.isna(val):
            return None
    except Exception:
        pass
    s = str(val).strip()
    if not s or s.lower() in ('nan', 'none', ''):
        return None
    for fmt in ('%Y-%m-%d', '%m/%d/%Y', '%m-%d-%Y', '%d/%m/%Y', '%B %d, %Y', '%b %d, %Y'):
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            continue
    return None


def _days_since(d: date) -> int:
    return (date.today() - d).days


def _extract_text_from_content(content: Any) -> str:
    """Extract text from LangChain AI message content, skipping thinking blocks."""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        for block in content:
            if isinstance(block, dict):
                if block.get('type') == 'text':
                    return block.get('text', '')
            elif hasattr(block, 'type') and getattr(block, 'type', '') == 'text':
                return getattr(block, 'text', '')
            elif hasattr(block, 'text') and not hasattr(block, 'thinking'):
                return block.text
        # If only thinking blocks found, try again without type filter
        for block in content:
            if hasattr(block, 'text'):
                return block.text
    return str(content)


def generate_marketing_messages(
    customers: List[Dict[str, Any]],
    business_name: str = "Our Business"
) -> List[str]:
    """
    Use LangChain + Claude claude-opus-4-6 with adaptive thinking to generate
    3 distinct SMS marketing messages for customer re-engagement.
    """
    # ── Analyze customer data for context ──────────────────────────────────
    last_visit_dates = []
    for c in customers:
        d = _parse_date(c.get('Last Visit'))
        if d:
            last_visit_dates.append(d)

    avg_days = 0
    if last_visit_dates:
        avg_days = int(sum(_days_since(d) for d in last_visit_dates) / len(last_visit_dates))

    if avg_days > 365:
        time_away = f"over {avg_days // 30} months"
    elif avg_days > 60:
        time_away = f"about {avg_days // 30} months"
    elif avg_days > 30:
        time_away = f"about {avg_days} days"
    elif avg_days > 0:
        time_away = f"{avg_days} days"
    else:
        time_away = "a while"

    # Sample first names for personalization hints
    sample_first_names = []
    for c in customers[:4]:
        fn = str(c.get('First Name', '') or '').strip()
        if fn and fn.lower() not in ('nan', 'none'):
            sample_first_names.append(fn)
    names_hint = ', '.join(sample_first_names) if sample_first_names else 'your customers'

    # ── Build LangChain chain ───────────────────────────────────────────────
    llm = ChatAnthropic(
        model="claude-opus-4-6",
        max_tokens=3000,
        thinking={"type": "adaptive"},
    )

    prompt = ChatPromptTemplate.from_messages([
        (
            "system",
            "You are an award-winning SMS marketing copywriter who specializes in "
            "emotionally intelligent customer win-back campaigns. Your messages are "
            "warm, genuine, and high-converting without ever feeling spammy or pushy."
        ),
        (
            "human",
            """Write 3 distinct SMS re-engagement messages for {customer_count} customers from **{business_name}**.

Customer context:
- These customers have been away for approximately **{time_away}**
- Sample names: {names_hint}
- Campaign goal: Win them back and encourage a return visit or purchase

Requirements:
- Messages must NOT be limited to 160 characters — write rich, compelling messages (200-350 chars ideal for multimedia SMS)
- Each message must feel like it was written specifically for this business and these customers
- Include the business name naturally at least once
- Do NOT use generic phrases like "We miss you" as the only appeal
- Include a specific, believable call-to-action at the end
- Each message must end with "Reply STOP to opt out"

Create 3 messages with clearly different strategies:
**Message 1 — Emotional & Personal**: Warm reconnection, genuine tone, light humor or nostalgia
**Message 2 — Value & Exclusive Offer**: Lead with a tangible benefit (e.g. special deal, loyalty reward, exclusive access)
**Message 3 — Curiosity & FOMO**: Tease something new, exciting, or improved — make them feel they're missing out

Respond ONLY with valid JSON (no markdown, no extra text):
{{"messages": ["<message 1>", "<message 2>", "<message 3>"]}}"""
        )
    ])

    chain = prompt | llm

    try:
        response: AIMessage = chain.invoke({
            "business_name": business_name,
            "customer_count": len(customers),
            "time_away": time_away,
            "names_hint": names_hint,
        })

        text = _extract_text_from_content(response.content)

        # Strip any markdown code fences
        text = re.sub(r'```(?:json)?\s*', '', text).strip()

        # Extract JSON object
        match = re.search(r'\{[\s\S]*\}', text)
        if match:
            data = json.loads(match.group())
            msgs = data.get('messages', [])
            if isinstance(msgs, list) and len(msgs) == 3 and all(isinstance(m, str) for m in msgs):
                return msgs

    except Exception as exc:
        print(f"[message_generator] LangChain/Claude error: {exc}")

    # ── Fallback messages ───────────────────────────────────────────────────
    return [
        (
            f"Hey! It's been {time_away} since we've seen you at {business_name} — "
            f"and honestly, we've been thinking about you. Whether life got busy or "
            f"you just needed a break, we totally get it. Swing by whenever you're ready. "
            f"We'd love to catch up! 😊 Reply STOP to opt out."
        ),
        (
            f"Exclusive offer for you from {business_name}: because you're a valued customer "
            f"who hasn't visited in {time_away}, we're unlocking a special 15% discount just "
            f"for your next visit. No hoops — just show this message. Valid 30 days. "
            f"Come claim it! Reply STOP to opt out."
        ),
        (
            f"A lot has changed at {business_name} since your last visit {time_away} ago — "
            f"new arrivals, fresh experiences, and a few things we think you'll genuinely love. "
            f"Customers who've come back lately can't stop talking about it. "
            f"Come see what you've been missing! Reply STOP to opt out."
        ),
    ]
