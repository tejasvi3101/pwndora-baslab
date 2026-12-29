import json
from typing import Dict, List, Optional

from app.core.config import MITRE_STIX_PATH
from app.schemas.schemas import MitreTechnique


# Curated official MITRE ATT&CK Enterprise metadata used as offline fallback when
# enterprise-attack.json STIX bundle is not mounted locally.
_BUILTIN_TECHNIQUES: List[dict] = [
    {
        "technique_id": "T1566.001",
        "name": "Phishing: Spearphishing Attachment",
        "tactics": ["Initial Access"],
        "description": "Adversaries may send spearphishing emails with a malicious attachment in an attempt to gain access to victim systems.",
        "data_sources": ["Application Log", "File Creation", "Network Traffic", "Process Creation"],
        "detection_info": "Monitor for office or email clients creating unexpected files or spawning scripting interpreter child processes.",
        "url": "https://attack.mitre.org/techniques/T1566/001/",
    },
    {
        "technique_id": "T1059.001",
        "name": "Command and Scripting Interpreter: PowerShell",
        "tactics": ["Execution"],
        "description": "Adversaries may abuse PowerShell commands and scripts for execution.",
        "data_sources": ["Command Execution", "Process Creation", "Script Execution"],
        "detection_info": "Monitor PowerShell Script Block Logging (Event ID 4104) and Process Creation (Event ID 4688 / Sysmon 1).",
        "url": "https://attack.mitre.org/techniques/T1059/001/",
    },
    {
        "technique_id": "T1547.001",
        "name": "Boot or Logon Autostart Execution: Registry Run Keys / Startup Folder",
        "tactics": ["Persistence", "Privilege Escalation"],
        "description": "Adversaries may achieve persistence by adding a program to a startup folder or referencing it with a Registry run key.",
        "data_sources": ["File Creation", "Windows Registry Key Modification"],
        "detection_info": "Monitor Sysmon Event ID 13 for modifications to HKCU/HKLM Run and RunOnce registry keys.",
        "url": "https://attack.mitre.org/techniques/T1547/001/",
    },
    {
        "technique_id": "T1070.001",
        "name": "Indicator Removal: Clear Windows Event Logs",
        "tactics": ["Defense Evasion"],
        "description": "Adversaries may clear Windows Event Logs to hide the activity of an intrusion.",
        "data_sources": ["Windows Event Log", "Command Execution"],
        "detection_info": "Monitor Windows Security Event ID 1102 and System Event ID 104 for log clearing.",
        "url": "https://attack.mitre.org/techniques/T1070/001/",
    },
    {
        "technique_id": "T1071.001",
        "name": "Application Layer Protocol: Web Protocols",
        "tactics": ["Command and Control"],
        "description": "Adversaries may communicate using OSI application layer protocols associated with web traffic (HTTP/HTTPS).",
        "data_sources": ["Network Connection Creation", "DNS Query", "Network Traffic Content"],
        "detection_info": "Analyze outbound HTTP/HTTPS connections (Sysmon Event ID 3) and DNS queries (Event ID 22) for periodic beaconing.",
        "url": "https://attack.mitre.org/techniques/T1071/001/",
    },
    {
        "technique_id": "T1078",
        "name": "Valid Accounts",
        "tactics": ["Defense Evasion", "Persistence", "Privilege Escalation", "Initial Access"],
        "description": "Adversaries may obtain and abuse credentials of existing accounts as a means of gaining Initial Access, Persistence, Privilege Escalation, or Defense Evasion.",
        "data_sources": ["Logon Session", "User Account Authentication"],
        "detection_info": "Correlate Windows Security Event ID 4624 with anomalous IP addresses, logon types, and time windows.",
        "url": "https://attack.mitre.org/techniques/T1078/",
    },
    {
        "technique_id": "T1110.003",
        "name": "Brute Force: Password Spraying",
        "tactics": ["Credential Access"],
        "description": "Adversaries may use a single or small list of commonly used passwords against many different accounts to avoid account lockouts.",
        "data_sources": ["User Account Authentication"],
        "detection_info": "Aggregate Windows Event ID 4625 by source IP and count distinct target usernames over short windows.",
        "url": "https://attack.mitre.org/techniques/T1110/003/",
    },
    {
        "technique_id": "T1087.002",
        "name": "Account Discovery: Domain Account",
        "tactics": ["Discovery"],
        "description": "Adversaries may attempt to get a listing of domain accounts to identify privileged targets.",
        "data_sources": ["Command Execution", "Process Creation", "Active Directory Object Access"],
        "detection_info": "Alert on non-admin users invoking directory enumeration utilities via Event ID 4688 or Sysmon 1.",
        "url": "https://attack.mitre.org/techniques/T1087/002/",
    },
    {
        "technique_id": "T1098",
        "name": "Account Manipulation",
        "tactics": ["Persistence", "Privilege Escalation"],
        "description": "Adversaries may manipulate accounts to maintain and/or elevate access to victim systems.",
        "data_sources": ["Group Metadata", "User Account Modification"],
        "detection_info": "Monitor Windows Security Event IDs 4728, 4732, and 4756 for unexpected privileged group additions.",
        "url": "https://attack.mitre.org/techniques/T1098/",
    },
    {
        "technique_id": "T1021.001",
        "name": "Remote Services: Remote Desktop Protocol",
        "tactics": ["Lateral Movement"],
        "description": "Adversaries may use Valid Accounts to log into a computer using the Remote Desktop Protocol (RDP).",
        "data_sources": ["Logon Session", "Network Connection Creation"],
        "detection_info": "Correlate Event ID 4624 (Logon Type 10) and Sysmon Event ID 3 for unexpected TCP/3389 lateral sessions.",
        "url": "https://attack.mitre.org/techniques/T1021/001/",
    },
    {
        "technique_id": "T1135",
        "name": "Network Share Discovery",
        "tactics": ["Discovery"],
        "description": "Adversaries may look for folders and drives shared on remote systems as a means of identifying sources of information.",
        "data_sources": ["Network Share Access", "Command Execution"],
        "detection_info": "Monitor Windows Event ID 5140 for rapid access across multiple distinct network shares.",
        "url": "https://attack.mitre.org/techniques/T1135/",
    },
    {
        "technique_id": "T1005",
        "name": "Data from Local System",
        "tactics": ["Collection"],
        "description": "Adversaries may search local system sources, such as file systems and configuration files, to find files of interest.",
        "data_sources": ["File Access", "File Creation", "Process Creation"],
        "detection_info": "Monitor bulk file read/copy operations into local temporary or staging directories.",
        "url": "https://attack.mitre.org/techniques/T1005/",
    },
    {
        "technique_id": "T1074.001",
        "name": "Data Staged: Local Data Staging",
        "tactics": ["Collection"],
        "description": "Adversaries may stage collected data in a central location or directory on the local system prior to exfiltration.",
        "data_sources": ["File Creation", "Process Creation", "Command Execution"],
        "detection_info": "Detect large archive creation (e.g., 7z/zip) in ProgramData or Temp directories via Sysmon 1 and 11.",
        "url": "https://attack.mitre.org/techniques/T1074/001/",
    },
    {
        "technique_id": "T1041",
        "name": "Exfiltration Over C2 Channel",
        "tactics": ["Exfiltration"],
        "description": "Adversaries may steal data by exfiltrating it over an existing command and control channel.",
        "data_sources": ["Network Connection Creation", "Network Traffic Flow"],
        "detection_info": "Alert on unusual outbound data volume spikes to uncategorized external IP addresses.",
        "url": "https://attack.mitre.org/techniques/T1041/",
    },
    {
        "technique_id": "T1490",
        "name": "Inhibit System Recovery",
        "tactics": ["Impact"],
        "description": "Adversaries may delete or remove built-in data and turn off services designed to aid in the recovery of a corrupted system.",
        "data_sources": ["Command Execution", "Process Creation"],
        "detection_info": "Monitor Event ID 4688 and Sysmon 1 for invocations of recovery-management utilities.",
        "url": "https://attack.mitre.org/techniques/T1490/",
    },
    {
        "technique_id": "T1053.005",
        "name": "Scheduled Task/Job: Scheduled Task",
        "tactics": ["Execution", "Persistence", "Privilege Escalation"],
        "description": "Adversaries may abuse the Windows Task Scheduler to perform task scheduling for initial or recurring execution.",
        "data_sources": ["Scheduled Job Creation", "Windows Event Log"],
        "detection_info": "Monitor Windows Security Event ID 4698 for unexpected scheduled task creation.",
        "url": "https://attack.mitre.org/techniques/T1053/005/",
    },
    {
        "technique_id": "T1003.001",
        "name": "OS Credential Dumping: LSASS Memory",
        "tactics": ["Credential Access"],
        "description": "Adversaries may attempt to access credential material stored in the process memory of the Local Security Authority Subsystem Service (LSASS).",
        "data_sources": ["Process Access"],
        "detection_info": "Monitor Sysmon Event ID 10 for unexpected access handles targeting lsass.exe.",
        "url": "https://attack.mitre.org/techniques/T1003/001/",
    },
    {
        "technique_id": "T1055",
        "name": "Process Injection",
        "tactics": ["Defense Evasion", "Privilege Escalation"],
        "description": "Adversaries may inject code into processes in order to evade process-based defenses.",
        "data_sources": ["Process Access", "Module Load"],
        "detection_info": "Monitor Sysmon Event ID 8 and 10 for anomalous cross-process memory interactions.",
        "url": "https://attack.mitre.org/techniques/T1055/",
    },
]


class AttackService:
    """Loads official MITRE ATT&CK STIX bundle when available, with a curated
    offline Enterprise ATT&CK dataset fallback.
    """

    def __init__(self):
        self._techniques: Dict[str, MitreTechnique] = {}
        self.source_mode: str = "builtin-curated-enterprise-attack"
        self.load()

    def load(self) -> None:
        if MITRE_STIX_PATH.exists():
            try:
                bundle = json.loads(MITRE_STIX_PATH.read_text(encoding="utf-8"))
                parsed = {}
                for obj in bundle.get("objects", []):
                    if obj.get("type") != "attack-pattern":
                        continue
                    if obj.get("revoked") or obj.get("x_mitre_deprecated"):
                        continue
                    ext_refs = obj.get("external_references", [])
                    mitre_ref = next(
                        (r for r in ext_refs if r.get("source_name") == "mitre-attack"),
                        None,
                    )
                    if not mitre_ref or "external_id" not in mitre_ref:
                        continue
                    tid = mitre_ref["external_id"]
                    tactics = [
                        p["phase_name"].replace("-", " ").title()
                        for p in obj.get("kill_chain_phases", [])
                        if p.get("kill_chain_name") == "mitre-attack"
                    ]
                    parsed[tid] = MitreTechnique(
                        technique_id=tid,
                        name=obj.get("name", tid),
                        tactics=tactics,
                        description=obj.get("description", ""),
                        data_sources=obj.get("x_mitre_data_sources", []),
                        detection_info=obj.get("x_mitre_detection", "See MITRE ATT&CK reference."),
                        url=mitre_ref.get("url", f"https://attack.mitre.org/techniques/{tid.replace('.', '/')}/"),
                        deprecated=bool(obj.get("x_mitre_deprecated", False)),
                        revoked=bool(obj.get("revoked", False)),
                    )
                if parsed:
                    self._techniques = parsed
                    self.source_mode = "official-stix-bundle"
                    return
            except Exception:
                pass

        # Fallback curated dataset
        self._techniques = {
            item["technique_id"]: MitreTechnique(**item) for item in _BUILTIN_TECHNIQUES
        }
        self.source_mode = "builtin-curated-enterprise-attack"

    def list_techniques(
        self,
        search: Optional[str] = None,
        tactic: Optional[str] = None,
        limit: int = 100,
    ) -> List[MitreTechnique]:
        results = list(self._techniques.values())
        if tactic:
            t_lower = tactic.lower()
            results = [t for t in results if any(t_lower == tac.lower() for tac in t.tactics)]
        if search:
            q = search.lower()
            results = [
                t
                for t in results
                if q in t.technique_id.lower()
                or q in t.name.lower()
                or q in t.description.lower()
            ]
        return results[:limit]

    def get_technique(self, technique_id: str) -> Optional[MitreTechnique]:
        return self._techniques.get(technique_id.upper())

    def total_count(self) -> int:
        return len(self._techniques)


attack_service = AttackService()
