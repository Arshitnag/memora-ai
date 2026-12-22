
import os
from pathlib import Path

from dotenv import load_dotenv
from qdrant_client import QdrantClient
from mem0.vector_stores.pgvector import PGVector

# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL is missing from backend/.env"
    )

SOURCE_COLLECTION = "memora_local_768"
TARGET_COLLECTION = "memora_cloud_768"

EXPECTED_DIMENSIONS = 768
EXPECTED_RECORDS = 9

# --------------------------------------------------
# CONNECT TO QDRANT (SOURCE)
# --------------------------------------------------

qdrant = QdrantClient(
    path=str(BASE_DIR / "qdrant_data")
)

# --------------------------------------------------
# CONNECT TO NEON PGVECTOR (TARGET)
# --------------------------------------------------

pg = PGVector(
    dbname="postgres",
    collection_name=TARGET_COLLECTION,
    embedding_model_dims=EXPECTED_DIMENSIONS,
    user=None,
    password=None,
    host=None,
    port=None,
    diskann=False,
    hnsw=True,
    minconn=1,
    maxconn=3,
    connection_string=DATABASE_URL,
)

try:

    # --------------------------------------------------
    # READ EXISTING QDRANT MEMORIES
    # --------------------------------------------------

    points, next_offset = qdrant.scroll(
        collection_name=SOURCE_COLLECTION,
        limit=1000,
        with_payload=True,
        with_vectors=True,
    )

    if next_offset is not None:
        raise RuntimeError(
            "More than one Qdrant page exists. "
            "Migration stopped safely."
        )

    if len(points) != EXPECTED_RECORDS:
        raise RuntimeError(
            f"Expected {EXPECTED_RECORDS} records, "
            f"found {len(points)}."
        )

    ids = []
    vectors = []
    payloads = []

    # --------------------------------------------------
    # VALIDATE AND EXTRACT DENSE VECTORS
    # --------------------------------------------------

    for point in points:

        vector = point.vector

        # Qdrant stores both unnamed dense and BM25 sparse vectors.
        if isinstance(vector, dict):

            if "" not in vector:
                raise RuntimeError(
                    f"Unnamed dense vector missing for {point.id}"
                )

            # Extract only the unnamed dense vector.
            # Sparse BM25 vectors are not supported by this PGVector store.
            vector = vector[""]

        if vector is None:
            raise RuntimeError(
                f"Missing vector for {point.id}"
            )

        if len(vector) != EXPECTED_DIMENSIONS:
            raise RuntimeError(
                f"Invalid vector dimensions for {point.id}: "
                f"{len(vector)}"
            )

        payload = point.payload or {}

        if not payload.get("user_id"):
            raise RuntimeError(
                f"Missing user_id for {point.id}"
            )

        if not payload.get("data"):
            raise RuntimeError(
                f"Missing memory text for {point.id}"
            )

        ids.append(str(point.id))
        vectors.append(list(vector))
        payloads.append(payload)

    if len(set(ids)) != len(ids):
        raise RuntimeError(
            "Duplicate memory IDs found. Migration stopped."
        )

    print("Source records validated:", len(points))
    print("All dense vectors have 768 dimensions.")
    print("All records contain memory text and user IDs.")

    # --------------------------------------------------
    # CHECK TARGET COLLECTION
    # --------------------------------------------------

    existing_tables = pg.list_cols()

    if TARGET_COLLECTION in existing_tables:

        info = pg.col_info()

        if info["count"] != 0:
            raise RuntimeError(
                f"Target collection already contains "
                f"{info['count']} records. "
                "Nothing was inserted."
            )

    # --------------------------------------------------
    # INSERT INTO NEON
    # --------------------------------------------------

    print("\nStarting migration to Neon...")

    pg.insert(
        vectors=vectors,
        payloads=payloads,
        ids=ids,
    )

    # --------------------------------------------------
    # VERIFY MIGRATION
    # --------------------------------------------------

    result = pg.col_info()

    print("\n--- MIGRATION RESULT ---")
    print("Neon collection:", result["name"])
    print("Neon records:", result["count"])
    print("Collection size:", result["size"])

    if result["count"] != EXPECTED_RECORDS:
        raise RuntimeError(
            "Record count mismatch. "
            "Keep Qdrant untouched."
        )

    # Verify original IDs and payloads.
    migrated = pg.list(top_k=EXPECTED_RECORDS)

    migrated_by_id = {
        item.id: item.payload
        for item in migrated
    }

    if len(migrated_by_id) != EXPECTED_RECORDS:
        raise RuntimeError(
            "Could not verify all migrated IDs."
        )

    for memory_id, original_payload in zip(ids, payloads):

        migrated_payload = migrated_by_id.get(memory_id)

        if migrated_payload != original_payload:
            raise RuntimeError(
                f"Payload verification failed for {memory_id}"
            )

    print("\nSUCCESS!")
    print("All nine memories were migrated and verified.")
    print("Original IDs and payloads are preserved.")
    print("Original Qdrant data remains untouched.")

finally:

    qdrant.close()

    if pg.connection_pool:
        pg.connection_pool.close()
