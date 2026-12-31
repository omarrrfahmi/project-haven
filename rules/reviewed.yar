// Reviewed synthetic test indicator. Does not claim real-world malware coverage.
// Rule imports, includes, external modules and active execution are prohibited.
rule HAVEN_EICAR_Test_Indicator {
    meta:
        description = "EICAR test marker, not a diagnosis of malware"
        reviewed = "2027-01-01"
    strings:
        $marker = "EICAR-STANDARD-ANTIVIRUS-TEST-FILE" ascii
    condition:
        filesize < 20MB and $marker
}
