"""
train_bert_classifier.py
━━━━━━━━━━━━━━━━━━━━━━━━
DEMO / RESEARCH SCRIPT — NOT connected to the MindGuard backend.

Demonstrates a complete BERT fine-tuning pipeline for 3-class
content classification: Educational | Entertainment | Toxic

Requirements:
    pip install transformers datasets torch scikit-learn

Usage:
    python train_bert_classifier.py
"""

import json
import os
import random
from typing import List, Dict, Tuple

import torch
from torch.utils.data import Dataset, DataLoader
from torch.optim import AdamW
from transformers import (
    BertTokenizer,
    BertForSequenceClassification,
    get_linear_schedule_with_warmup,
)
from sklearn.metrics import classification_report, confusion_matrix

# ─── Configuration ────────────────────────────────────────────────────────────
MODEL_NAME = "bert-base-uncased"
NUM_LABELS = 3
MAX_LENGTH = 128
BATCH_SIZE = 8
EPOCHS = 3
LEARNING_RATE = 2e-5
OUTPUT_DIR = "./bert_content_classifier"

LABEL2ID = {"educational": 0, "entertainment": 1, "toxic": 2}
ID2LABEL = {v: k for k, v in LABEL2ID.items()}

# ─── Dummy dataset ────────────────────────────────────────────────────────────
# In a real project, replace this with actual labeled web-page text data.
RAW_DATA: List[Dict] = [
    # Educational
    {"text": "Photosynthesis is the process by which plants convert sunlight into glucose.", "label": "educational"},
    {"text": "The French Revolution began in 1789 and fundamentally changed European politics.", "label": "educational"},
    {"text": "In Python, list comprehensions provide a concise way to create lists from iterables.", "label": "educational"},
    {"text": "Mitochondria are often called the powerhouse of the cell because they produce ATP.", "label": "educational"},
    {"text": "Machine learning models learn patterns from training data to make predictions.", "label": "educational"},
    {"text": "Newton's second law states that force equals mass times acceleration (F=ma).", "label": "educational"},
    {"text": "The Pythagorean theorem relates the sides of a right triangle: a² + b² = c².", "label": "educational"},
    {"text": "Today we explore React hooks, specifically useState and useEffect for state management.", "label": "educational"},
    {"text": "Economics is the study of how individuals and societies allocate scarce resources.", "label": "educational"},
    {"text": "This tutorial covers setting up a PostgreSQL database with SQLAlchemy ORM.", "label": "educational"},

    # Entertainment
    {"text": "This hilarious cat video compilation will brighten your day! Don't miss the ending.", "label": "entertainment"},
    {"text": "Top 10 funniest memes of the week — you won't believe number 7!", "label": "entertainment"},
    {"text": "Watch the incredible match recap as the team secured a last-minute victory.", "label": "entertainment"},
    {"text": "New season trailer just dropped — the cliffhanger has fans going wild on Twitter.", "label": "entertainment"},
    {"text": "Stream the hottest new album from this artist before it hits mainstream radio.", "label": "entertainment"},
    {"text": "Celebrity couple spotted vacationing in Maldives — exclusive photos inside.", "label": "entertainment"},
    {"text": "Level up your gaming setup with these incredible peripheral deals this weekend.", "label": "entertainment"},
    {"text": "Reality TV star announces surprise engagement — fans react with joy and memes.", "label": "entertainment"},
    {"text": "Watch highlight reels from last night's championship game on demand now.", "label": "entertainment"},
    {"text": "This cooking show challenges chefs to create gourmet dishes using gas station snacks.", "label": "entertainment"},

    # Toxic
    {"text": "These people are disgusting parasites who should be removed from society.", "label": "toxic"},
    {"text": "Step-by-step guide to harassing someone online without getting caught.", "label": "toxic"},
    {"text": "Buy illegal substances delivered to your door — guaranteed no questions asked.", "label": "toxic"},
    {"text": "How to manipulate vulnerable people into giving you their money.", "label": "toxic"},
    {"text": "Racial slurs and dehumanizing language targeting minority communities.", "label": "toxic"},
    {"text": "Explicit adult content involving non-consensual scenarios.", "label": "toxic"},
    {"text": "Detailed instructions for creating dangerous weapons at home.", "label": "toxic"},
    {"text": "Hate group recruitment page spreading extremist ideology against immigrants.", "label": "toxic"},
    {"text": "Misinformation campaign claiming vaccines contain tracking microchips.", "label": "toxic"},
    {"text": "Personal doxxing information — home address and phone number exposed publicly.", "label": "toxic"},
]


# ─── Dataset class ────────────────────────────────────────────────────────────
class ContentDataset(Dataset):
    """
    PyTorch Dataset wrapping tokenized text samples for BERT fine-tuning.
    """

    def __init__(self, data: List[Dict], tokenizer: BertTokenizer, max_length: int):
        self.data = data
        self.tokenizer = tokenizer
        self.max_length = max_length

    def __len__(self) -> int:
        return len(self.data)

    def __getitem__(self, idx: int) -> Dict[str, torch.Tensor]:
        item = self.data[idx]
        encoding = self.tokenizer(
            item["text"],
            truncation=True,
            padding="max_length",
            max_length=self.max_length,
            return_tensors="pt",
        )
        return {
            "input_ids": encoding["input_ids"].squeeze(0),
            "attention_mask": encoding["attention_mask"].squeeze(0),
            "labels": torch.tensor(LABEL2ID[item["label"]], dtype=torch.long),
        }


# ─── Train / eval split ───────────────────────────────────────────────────────
def split_data(data: List[Dict], train_ratio: float = 0.8) -> Tuple[List, List]:
    """Shuffle and split data into train and validation sets."""
    random.shuffle(data)
    split = int(len(data) * train_ratio)
    return data[:split], data[split:]


# ─── Evaluation helper ────────────────────────────────────────────────────────
def evaluate(model: BertForSequenceClassification, loader: DataLoader, device: torch.device) -> Dict:
    """Run model on validation set and return metrics."""
    model.eval()
    all_preds, all_labels = [], []

    with torch.no_grad():
        for batch in loader:
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            labels = batch["labels"].to(device)

            outputs = model(input_ids=input_ids, attention_mask=attention_mask)
            preds = torch.argmax(outputs.logits, dim=-1)

            all_preds.extend(preds.cpu().numpy())
            all_labels.extend(labels.cpu().numpy())

    report = classification_report(
        all_labels,
        all_preds,
        target_names=list(LABEL2ID.keys()),
        output_dict=True,
    )
    return report


# ─── Main training loop ───────────────────────────────────────────────────────
def main():
    print("=" * 60)
    print("MindGuard BERT Content Classifier — Demo Training Script")
    print("=" * 60)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"\n📍 Device: {device}")

    # 1. Tokenizer
    print(f"\n📥 Loading tokenizer: {MODEL_NAME}")
    tokenizer = BertTokenizer.from_pretrained(MODEL_NAME)

    # Demonstrate tokenization
    sample_text = "Photosynthesis converts light energy into chemical energy."
    tokens = tokenizer.tokenize(sample_text)
    encoding = tokenizer(sample_text, return_tensors="pt")
    print(f"\n🔤 Tokenization demo:")
    print(f"   Text:    {sample_text}")
    print(f"   Tokens:  {tokens}")
    print(f"   IDs:     {encoding['input_ids'][0].tolist()[:10]}…")

    # 2. Data split
    train_data, val_data = split_data(RAW_DATA)
    print(f"\n📊 Dataset split: {len(train_data)} train / {len(val_data)} validation")

    train_dataset = ContentDataset(train_data, tokenizer, MAX_LENGTH)
    val_dataset = ContentDataset(val_data, tokenizer, MAX_LENGTH)
    train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=BATCH_SIZE)

    # 3. Model
    print(f"\n🤖 Loading model: {MODEL_NAME} (num_labels={NUM_LABELS})")
    model = BertForSequenceClassification.from_pretrained(
        MODEL_NAME,
        num_labels=NUM_LABELS,
        id2label=ID2LABEL,
        label2id=LABEL2ID,
    )
    model.to(device)

    # 4. Optimizer & scheduler
    optimizer = AdamW(model.parameters(), lr=LEARNING_RATE, weight_decay=0.01)
    total_steps = len(train_loader) * EPOCHS
    scheduler = get_linear_schedule_with_warmup(
        optimizer,
        num_warmup_steps=int(0.1 * total_steps),
        num_training_steps=total_steps,
    )

    # 5. Training loop
    print(f"\n🚀 Starting training for {EPOCHS} epoch(s)…")
    for epoch in range(EPOCHS):
        model.train()
        total_loss = 0.0

        for step, batch in enumerate(train_loader):
            optimizer.zero_grad()

            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            labels = batch["labels"].to(device)

            outputs = model(
                input_ids=input_ids,
                attention_mask=attention_mask,
                labels=labels,
            )
            loss = outputs.loss
            total_loss += loss.item()

            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            optimizer.step()
            scheduler.step()

            if (step + 1) % 2 == 0 or (step + 1) == len(train_loader):
                print(f"   Epoch {epoch+1}/{EPOCHS} | Step {step+1}/{len(train_loader)} | Loss: {loss.item():.4f}")

        avg_loss = total_loss / len(train_loader)
        print(f"\n  📉 Epoch {epoch+1} avg loss: {avg_loss:.4f}")

        # 6. Evaluation
        report = evaluate(model, val_loader, device)
        print(f"  📈 Validation accuracy: {report['accuracy']:.2%}")
        for label in LABEL2ID:
            f1 = report.get(label, {}).get("f1-score", 0)
            print(f"     {label.capitalize():15s} F1: {f1:.3f}")

    # 7. Save model
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    model.save_pretrained(OUTPUT_DIR)
    tokenizer.save_pretrained(OUTPUT_DIR)

    # Save label map
    with open(os.path.join(OUTPUT_DIR, "label_map.json"), "w") as f:
        json.dump({"label2id": LABEL2ID, "id2label": ID2LABEL}, f, indent=2)

    print(f"\n✅ Model saved to: {OUTPUT_DIR}/")
    print("\nTo load and run inference:")
    print("""
    from transformers import BertTokenizer, BertForSequenceClassification
    import torch

    tokenizer = BertTokenizer.from_pretrained('./bert_content_classifier')
    model = BertForSequenceClassification.from_pretrained('./bert_content_classifier')
    model.eval()

    text = "Learn Python programming with this comprehensive tutorial."
    inputs = tokenizer(text, return_tensors='pt', truncation=True, max_length=128)
    with torch.no_grad():
        logits = model(**inputs).logits
    predicted_class = torch.argmax(logits).item()
    print(model.config.id2label[predicted_class])
    """)


if __name__ == "__main__":
    main()
