""" Of all the retrieved (k) how many were relevant """
def precision_at_k(retrieved: list[str], relevant: list[str], k: int) -> float:
    print(len(retrieved))
    retrieved_k = retrieved[:k]

    if not retrieved_k:
        return 0.0

    relevant_count = len(set(retrieved_k) & set(relevant))

    return relevant_count / k

""" Of all the relevant how many were retrieved """
def recall_at_k(retrieved: list[str], relevant: list[str], k: int) -> float:
    if not relevant:
        return 0.0

    retrieved_k = set(retrieved[:k])
    relevant_count = len(retrieved_k & set(relevant))

    return relevant_count / len(set(relevant))

""" MRR - Per query the reciprocal rank of the the first relevant retrieved result """
def reciprocal_rank(retrieved: list[str], relevant: list[str]) -> float:
    relevant_set = set(relevant)

    for rank, source in enumerate(retrieved, start=1):
        if source in relevant_set:
            return 1 / rank

    return 0.0
