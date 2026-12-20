from database import (
    create_table,
    save_document,
    get_document,
    get_all_documents
)

create_table()

doc_id = save_document(
    "sample.pdf",
    "This is my first extracted text."
)

print("Saved document ID:", doc_id)

document = get_document(doc_id)

print("Filename:", document["filename"])
print("Text:", document["extracted_text"])

print("All documents:")

for doc in get_all_documents():
    print(doc["id"], doc["filename"])