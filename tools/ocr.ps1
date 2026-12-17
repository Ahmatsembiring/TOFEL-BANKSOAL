$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Drawing
$null=[Windows.Data.Pdf.PdfDocument,Windows.Data.Pdf,ContentType=WindowsRuntime]
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null=[Windows.Storage.Streams.InMemoryRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime]
$methods=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
$generic=($methods | Where-Object { $_.IsGenericMethod -and $_.GetGenericArguments().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$action=($methods | Where-Object { !$_.IsGenericMethod })[0]
function Wait-WinResult($op,$ty) {
 if($ty){$t=$generic.MakeGenericMethod($ty).Invoke($null,@($op))}else{$t=$action.Invoke($null,@($op))}
 $t.Wait()
 if($ty){$t.Result}
}
$null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Storage.FileAccessMode,Windows.Storage,ContentType=WindowsRuntime]
$engine=[Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
$images=Get-ChildItem work -Filter '*.png' | Where-Object Name -match '^\d-\d+\.png$'
foreach($img in $images){
 $target=[IO.Path]::ChangeExtension($img.FullName,"json")
 if(Test-Path $target){continue}
 $file=Wait-WinResult ([Windows.Storage.StorageFile]::GetFileFromPathAsync($img.FullName)) ([Windows.Storage.StorageFile])
 $stream=Wait-WinResult ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
 $decoder=Wait-WinResult ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
 $bitmap=Wait-WinResult ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
 $result=Wait-WinResult ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
 $rows=foreach($line in $result.Lines){foreach($word in $line.Words){
 $r=$word.BoundingRect
 ,@([int]$r.X,[int]$r.Y,[int]$r.Width,[int]$r.Height,$word.Text)
 }}
 [IO.File]::WriteAllText($target,($rows|ConvertTo-Json -Compress))
 $stream.Dispose()
 $bitmap.Dispose()
 $img.Name
}
