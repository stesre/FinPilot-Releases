[Setup]
AppId=FinPilot.Windows
AppName=FinPilot
AppVersion={#ProductVersion}
AppPublisher=FinPilot
AppSupportURL=https://stesre.github.io/FinPilot-Releases/
DefaultDirName={localappdata}\Programs\FinPilot
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
DisableProgramGroupPage=yes
DisableWelcomePage=no
UninstallDisplayIcon={app}\FinPilot.exe
SetupIconFile=FinPilot.ico
VersionInfoVersion={#NumericVersion}.0
OutputBaseFilename=FinPilot-Windows-v{#ProductVersion}-x64-Setup
Compression=zip
SolidCompression=no
WizardStyle=modern

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "{#Payload}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{userprograms}\FinPilot"; Filename: "{app}\FinPilot.exe"; WorkingDir: "{app}"
Name: "{userdesktop}\FinPilot"; Filename: "{app}\FinPilot.exe"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\FinPilot.exe"; Description: "{cm:LaunchProgram,FinPilot}"; WorkingDir: "{app}"; Flags: nowait postinstall skipifsilent
