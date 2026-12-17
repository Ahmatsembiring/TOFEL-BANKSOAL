$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$inputData=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadToEnd())) | ConvertFrom-Json
$voice=[System.Speech.Synthesis.SpeechSynthesizer]::new()
$stream=[IO.MemoryStream]::new()
try {
 $name=if($inputData.voice -eq 'Woman'){'Zira'}else{'David'}
 $match=$voice.GetInstalledVoices() | Where-Object {$_.VoiceInfo.Name.Contains($name)} | Select-Object -First 1
 if($match){$voice.SelectVoice($match.VoiceInfo.Name)}
 if($inputData.voice -eq 'Narrator'){$voice.Rate=-2}
 $voice.SetOutputToWaveStream($stream)
 $voice.Speak([string]$inputData.text)
 $voice.SetOutputToNull()
 $out=[Console]::OpenStandardOutput()
 $out.Write($stream.ToArray(),0,$stream.Length)
 $out.Flush()
} finally {
 $stream.Dispose()
 $voice.Dispose()
}