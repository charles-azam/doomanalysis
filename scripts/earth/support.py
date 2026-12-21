# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy"]
# ///
"""Only show grid changes when at least 80% of months have a contributor in both periods."""
import gzip

import numpy as np

from source import PUBLIC, packed


def read(*, layer: str) -> np.ndarray:
    return np.frombuffer(buffer=gzip.decompress(data=(PUBLIC / "weather" / (layer+".bin")).read_bytes()),
                         dtype="<u2").astype(dtype=np.int32)


def main() -> None:
    for key in ("tmp","pre"):
        for period, reference, required in [("91","61",288),("25","91",10)]:
            lhs = read(layer=f"{key}-{period}")
            rhs = read(layer=f"{key}-{reference}")
            valid = (lhs!=65535)&(rhs!=65535)&(read(layer=f"{key}-n{period}")>=required)&(read(layer=f"{key}-n{reference}")>=288)
            print(key,period,valid.sum())
            packed(path=f"weather/{key}-d{period}.bin", values=np.where(valid, lhs-rhs+32768, 65535))


if __name__=="__main__":
    main()
